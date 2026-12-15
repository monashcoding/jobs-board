package utils

import (
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestSourceResultHealthy(t *testing.T) {
	cases := []struct {
		name    string
		result  SourceResult
		healthy bool
	}{
		{"listings returned", SourceResult{Name: "prosple", Listings: 412}, true},
		{"recovered from checkpoint", SourceResult{Name: "linkedin", Listings: 839, Recovered: true}, true},
		{"empty result", SourceResult{Name: "janestreet"}, false},
		{"scrape error", SourceResult{Name: "atlassian", Err: errors.New("403")}, false},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := tc.result.Healthy(); got != tc.healthy {
				t.Errorf("Healthy() = %v, want %v", got, tc.healthy)
			}
		})
	}
}

func TestFormatSourceResults(t *testing.T) {
	results := []SourceResult{
		{Name: "prosple", Listings: 412, Duration: 3*time.Minute + 12*time.Second + 400*time.Millisecond},
		{Name: "linkedin", Listings: 839, Recovered: true},
		{Name: "janestreet", Duration: 2 * time.Second},
		{Name: "atlassian", Err: errors.New("failed to fetch: status 403"), Duration: time.Second},
	}

	got := FormatSourceResults(results)
	want := strings.Join([]string{
		"✅ **prosple**: 412 listings (3m12s)",
		"♻️ **linkedin**: 839 listings (from checkpoint)",
		"⚠️ **janestreet**: 0 listings (2s)",
		"❌ **atlassian**: failed after 1s: `failed to fetch: status 403`",
	}, "\n")

	if got != want {
		t.Errorf("FormatSourceResults() =\n%s\nwant\n%s", got, want)
	}
}

func TestFormatSourceResultsNoSources(t *testing.T) {
	if got := FormatSourceResults(nil); got != "No sources ran." {
		t.Errorf("FormatSourceResults(nil) = %q", got)
	}
}

func TestFormatSourceResultsTruncatesLongErrors(t *testing.T) {
	long := strings.Repeat("x", 500)
	got := FormatSourceResults([]SourceResult{{Name: "prosple", Err: errors.New(long)}})

	if strings.Contains(got, long) {
		t.Error("long error was not truncated")
	}
	if !strings.Contains(got, "…") {
		t.Error("truncated error has no ellipsis")
	}
}

func TestFormatSourceResultsFitsEmbedField(t *testing.T) {
	var results []SourceResult
	for i := 0; i < 30; i++ {
		results = append(results, SourceResult{Name: "source", Err: errors.New(strings.Repeat("e", 300))})
	}

	got := FormatSourceResults(results)
	if n := len([]rune(got)); n > maxEmbedFieldValue {
		t.Errorf("formatted length %d exceeds Discord field limit %d", n, maxEmbedFieldValue)
	}
}

func TestFormatSourceResultsStripsBackticks(t *testing.T) {
	got := FormatSourceResults([]SourceResult{{Name: "prosple", Err: errors.New("bad `token`")}})
	if strings.Count(got, "`") != 2 {
		t.Errorf("error backticks leaked into the code span: %q", got)
	}
}

func TestSendScraperCompleteEmbedPayload(t *testing.T) {
	var got map[string]interface{}
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if err := json.NewDecoder(r.Body).Decode(&got); err != nil {
			t.Errorf("decode payload: %v", err)
		}
		w.WriteHeader(http.StatusNoContent)
	}))
	defer server.Close()
	t.Setenv("DISCORD_WEBHOOK_URL", server.URL)

	cases := []struct {
		name      string
		sources   []SourceResult
		wantTitle string
		wantColor float64
	}{
		{
			name:      "all healthy",
			sources:   []SourceResult{{Name: "prosple", Listings: 10}, {Name: "linkedin", Listings: 5, Recovered: true}},
			wantTitle: "✅ Scraper Completed",
			wantColor: 5763719,
		},
		{
			name:      "one failed",
			sources:   []SourceResult{{Name: "prosple", Listings: 10}, {Name: "atlassian", Err: errors.New("boom")}},
			wantTitle: "⚠️ Scraper Completed With Problems",
			wantColor: 15105570,
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got = nil
			if err := SendScraperCompleteEmbed(time.Now().Add(-time.Minute), 15, tc.sources); err != nil {
				t.Fatalf("SendScraperCompleteEmbed: %v", err)
			}

			embed := got["embeds"].([]interface{})[0].(map[string]interface{})
			if embed["title"] != tc.wantTitle {
				t.Errorf("title = %q, want %q", embed["title"], tc.wantTitle)
			}
			if embed["color"] != tc.wantColor {
				t.Errorf("color = %v, want %v", embed["color"], tc.wantColor)
			}

			fields := embed["fields"].([]interface{})
			sources := fields[len(fields)-1].(map[string]interface{})
			if sources["name"] != "Sources" || sources["value"] != FormatSourceResults(tc.sources) {
				t.Errorf("sources field = %v", sources)
			}
		})
	}
}

func TestRedactSecrets(t *testing.T) {
	t.Setenv("BRIGHTDATA_PASSWORD", "hunter2pass")
	t.Setenv("OPENAI_API_KEY", "sk-test-abc123")

	cases := []struct {
		name  string
		input string
		leaks []string
	}{
		{
			name:  "proxy url userinfo",
			input: `parse "http://brd-customer-1-zone-x:hunter2pass@brd.superproxy.io:33335": invalid port`,
			leaks: []string{"hunter2pass", "brd-customer-1-zone-x"},
		},
		{
			name:  "mongodb uri",
			input: "connect mongodb+srv://admin:s3cret@cluster0.example.net/db failed",
			leaks: []string{"s3cret", "admin:"},
		},
		{
			name:  "query string",
			input: `Get "https://api.example.com/jobs?token=abc&page=2": EOF`,
			leaks: []string{"token=abc"},
		},
		{
			name:  "bare secret env value",
			input: "401 Unauthorized for key sk-test-abc123",
			leaks: []string{"sk-test-abc123"},
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := RedactSecrets(tc.input)
			for _, leak := range tc.leaks {
				if strings.Contains(got, leak) {
					t.Errorf("RedactSecrets(%q) = %q, still contains %q", tc.input, got, leak)
				}
			}
		})
	}
}

func TestRedactSecretsKeepsPlainErrors(t *testing.T) {
	in := "failed to scrape Prosple: GraphQL query failed: status 403"
	if got := RedactSecrets(in); got != in {
		t.Errorf("RedactSecrets(%q) = %q, want unchanged", in, got)
	}
}

func TestFormatSourceResultsRedactsErrors(t *testing.T) {
	err := errors.New(`parse "http://user-1:pw999@brd.superproxy.io:33335": bad`)
	got := FormatSourceResults([]SourceResult{{Name: "linkedin", Err: err}})
	if strings.Contains(got, "pw999") {
		t.Errorf("proxy password leaked into embed: %q", got)
	}
}
