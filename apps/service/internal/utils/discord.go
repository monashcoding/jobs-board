package utils

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"regexp"
	"strings"
	"time"
)

// SendScraperLogsEmbed sends log entries to Discord as embeds, handling batching if needed
func SendScraperLogsEmbed(logs []LogEntry) error {
	// Get webhook URL from environment variable
	webhookURL := os.Getenv("DISCORD_WEBHOOK_URL")
	if webhookURL == "" {
		return fmt.Errorf("DISCORD_WEBHOOK_URL is not set in .env file")
	}

	// Discord has limits on embed size
	const maxDescriptionLength = 4000
	const maxEmbedPerMessage = 10 // Discord allows up to 10 embeds per message

	// Batch the logs into chunks that fit within Discord's limits
	var batches []string
	var currentBatch strings.Builder
	currentBatch.WriteString("```\n") // Start with code block formatting

	for _, entry := range logs {
		logLine := fmt.Sprintf("%s\n",
			RedactSecrets(strings.TrimSpace(entry.Message)))

		// If adding this line would exceed the description limit, start a new batch
		if currentBatch.Len()+len(logLine)+4 > maxDescriptionLength { // +4 for the closing ```
			currentBatch.WriteString("```")
			batches = append(batches, currentBatch.String())

			currentBatch.Reset()
			currentBatch.WriteString("```\n")
		}

		currentBatch.WriteString(logLine)
	}

	// Add the final batch if not empty
	if currentBatch.Len() > 4 { // More than just ```\n
		currentBatch.WriteString("```")
		batches = append(batches, currentBatch.String())
	}

	// Send batches as separate messages if needed
	for i := 0; i < len(batches); i += maxEmbedPerMessage {
		end := i + maxEmbedPerMessage
		if end > len(batches) {
			end = len(batches)
		}

		// Create embeds for this batch
		embeds := make([]map[string]interface{}, 0, end-i)

		for j := i; j < end; j++ {
			partNumber := ""
			if len(batches) > 1 {
				partNumber = fmt.Sprintf(" (Part %d/%d)", j+1, len(batches))
			}

			embeds = append(embeds, map[string]interface{}{
				"title":       "MPLOY Scraper Log" + partNumber,
				"description": batches[j],
				"color":       10181046, // Purple color
				"footer": map[string]interface{}{
					"text": "MPLOY Scraper v" + os.Getenv("VERSION"),
				},
				"timestamp": time.Now().Format(time.RFC3339),
			})
		}

		// Create payload with multiple embeds
		payload := map[string]interface{}{
			"embeds": embeds,
		}

		// Send this batch using the shared webhook function
		if err := sendDiscordWebhook(webhookURL, payload); err != nil {
			return err
		}

		// Rate limit our API calls to avoid Discord's rate limits
		if i+maxEmbedPerMessage < len(batches) {
			time.Sleep(1 * time.Second)
		}
	}

	return nil
}

// SendScraperStartEmbed sends a Discord embed notification when the scraper starts
func SendScraperStartEmbed() error {
	// Get webhook URL from environment variable
	webhookURL := os.Getenv("DISCORD_WEBHOOK_URL")
	if webhookURL == "" {
		return fmt.Errorf("DISCORD_WEBHOOK_URL is not set in .env file")
	}
	// Current time in RFC3339 format
	startTime := time.Now().Format(time.RFC3339)

	// Create embed payload
	payload := map[string]interface{}{
		"embeds": []map[string]interface{}{
			{
				"title":       "🚀 Scraper Started",
				"description": "Job scraping process has been initiated",
				"color":       3447003, // Blue color
				"fields": []map[string]interface{}{
					{
						"name":   "Start Time",
						"value":  startTime,
						"inline": true,
					},
				},
				"footer": map[string]interface{}{
					"text": "MPLOY Scraper v" + os.Getenv("VERSION"),
				},
				"timestamp": startTime,
			},
		},
	}

	return sendDiscordWebhook(webhookURL, payload)
}

// secretEnvVars are environment variables whose values must never reach
// Discord, even if an error message happens to quote one verbatim.
var secretEnvVars = []string{
	"BRIGHTDATA_PASSWORD",
	"BRIGHTDATA_API_TOKEN",
	"OPENAI_API_KEY",
	"MONGODB_URI",
	"DISCORD_WEBHOOK_URL",
}

var (
	// urlUserinfo matches the "user:pass@" part of a URL, as in the BrightData
	// proxy URL or a MongoDB connection string.
	urlUserinfo = regexp.MustCompile(`://[^/@\s"']+@`)
	// urlQuery matches a URL's query string, which can carry tokens.
	urlQuery = regexp.MustCompile(`(://[^\s"'?]*)\?[^\s"']*`)
)

// RedactSecrets strips credentials from text bound for Discord: URL userinfo,
// URL query strings, and the values of known secret environment variables.
// Scraper errors can quote the proxy URL, which embeds the BrightData password.
func RedactSecrets(s string) string {
	for _, name := range secretEnvVars {
		// Short values would mask unrelated text; none of these are short.
		if v := os.Getenv(name); len(v) >= 8 {
			s = strings.ReplaceAll(s, v, "["+name+"]")
		}
	}
	s = urlUserinfo.ReplaceAllString(s, "://[redacted]@")
	s = urlQuery.ReplaceAllString(s, "$1?[redacted]")
	return s
}

// maxEmbedFieldValue is Discord's limit on the length of an embed field value.
const maxEmbedFieldValue = 1024

// maxSourceErrorLength caps how much of one source's error is shown, so a
// verbose error (a whole HTML error page, say) cannot crowd out the others.
const maxSourceErrorLength = 180

// SourceResult is the outcome of running one scraper source in a run.
type SourceResult struct {
	Name     string
	Listings int
	// Err is set when the scraper returned an error; its listings are lost.
	Err error
	// Recovered is set when the listings came from an earlier attempt's
	// checkpoint rather than being scraped in this attempt.
	Recovered bool
	Duration  time.Duration
}

// Healthy reports whether the source produced listings. A source that returns
// nothing without an error is not healthy: every live source has listings, so
// zero means it broke quietly, and its stale listings stop expiring.
func (r SourceResult) Healthy() bool {
	return r.Err == nil && r.Listings > 0
}

// FormatSourceResults renders one line per source for the completion embed,
// fitted to Discord's field limit.
func FormatSourceResults(results []SourceResult) string {
	if len(results) == 0 {
		return "No sources ran."
	}

	lines := make([]string, 0, len(results))
	for _, r := range results {
		lines = append(lines, formatSourceResult(r))
	}

	out := strings.Join(lines, "\n")
	if runes := []rune(out); len(runes) > maxEmbedFieldValue {
		out = string(runes[:maxEmbedFieldValue-1]) + "…"
	}
	return out
}

func formatSourceResult(r SourceResult) string {
	took := ""
	if r.Duration > 0 {
		took = r.Duration.Round(time.Second).String()
	}

	switch {
	case r.Err != nil:
		msg := strings.ReplaceAll(RedactSecrets(strings.TrimSpace(r.Err.Error())), "`", "'")
		if runes := []rune(msg); len(runes) > maxSourceErrorLength {
			msg = string(runes[:maxSourceErrorLength-1]) + "…"
		}
		if took != "" {
			return fmt.Sprintf("❌ **%s**: failed after %s: `%s`", r.Name, took, msg)
		}
		return fmt.Sprintf("❌ **%s**: failed: `%s`", r.Name, msg)
	case r.Recovered:
		return fmt.Sprintf("♻️ **%s**: %d listings (from checkpoint)", r.Name, r.Listings)
	}

	icon := "✅"
	if r.Listings == 0 {
		icon = "⚠️"
	}
	line := fmt.Sprintf("%s **%s**: %d listings", icon, r.Name, r.Listings)
	if took != "" {
		line += fmt.Sprintf(" (%s)", took)
	}
	return line
}

// SendScraperCompleteEmbed sends a Discord embed notification when the scraper
// completes, with how each source fared.
func SendScraperCompleteEmbed(startTime time.Time, totalListings int, sources []SourceResult) error {
	// Get webhook URL from environment variable
	webhookURL := os.Getenv("DISCORD_WEBHOOK_URL")
	if webhookURL == "" {
		return fmt.Errorf("DISCORD_WEBHOOK_URL is not set in .env file")
	}
	// Calculate duration
	duration := time.Since(startTime)
	durationString := fmt.Sprintf("%d minutes %d seconds",
		int(duration.Minutes()),
		int(duration.Seconds())%60)

	// Current time in RFC3339 format
	endTime := time.Now().Format(time.RFC3339)

	unhealthy := 0
	for _, s := range sources {
		if !s.Healthy() {
			unhealthy++
		}
	}

	title := "✅ Scraper Completed"
	description := "All sources scraped successfully"
	color := 5763719 // Green
	if unhealthy > 0 {
		title = "⚠️ Scraper Completed With Problems"
		description = fmt.Sprintf("%d of %d sources failed or returned no listings", unhealthy, len(sources))
		color = 15105570 // Orange
	}

	// Create embed payload
	payload := map[string]interface{}{
		"embeds": []map[string]interface{}{
			{
				"title":       title,
				"description": description,
				"color":       color,
				"fields": []map[string]interface{}{
					{
						"name":   "End Time",
						"value":  endTime,
						"inline": true,
					},
					{
						"name":   "Duration",
						"value":  durationString,
						"inline": true,
					},
					{
						"name":   "Total Listings",
						"value":  fmt.Sprintf("%d", totalListings),
						"inline": true,
					},
					{
						"name":   "Sources",
						"value":  FormatSourceResults(sources),
						"inline": false,
					},
				},
				"footer": map[string]interface{}{
					"text": "MPLOY Scraper v" + os.Getenv("VERSION"),
				},
				"timestamp": endTime,
			},
		},
	}

	return sendDiscordWebhook(webhookURL, payload)
}

// sendDiscordWebhook sends a payload to a Discord webhook
func sendDiscordWebhook(webhookURL string, payload map[string]interface{}) error {
	// Marshal the payload to JSON
	jsonData, err := json.Marshal(payload)
	if err != nil {
		return err
	}

	// Send POST request to Discord
	resp, err := http.Post(webhookURL, "application/json", bytes.NewBuffer(jsonData))
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	// Check for errors in response
	if resp.StatusCode != http.StatusNoContent && resp.StatusCode != http.StatusOK {
		return fmt.Errorf("failed to send webhook, status code: %d", resp.StatusCode)
	}
	return nil
}
