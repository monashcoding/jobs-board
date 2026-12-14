package utils

import (
	"testing"

	"github.com/monashcoding/mploy-golang-core/internal/models"
)

// Deduplication drops every listing for an overridden company that did not come
// from the preferred source, so an override pointing at a source with no
// scraper silently removes that company from the board.
func TestSourceOverridesPointAtScrapedSources(t *testing.T) {
	removed := map[models.Source]bool{models.GRADCONNECTION: true}
	for company, source := range GetSourceOverrideMap() {
		if removed[source] {
			t.Errorf("%s is pinned to %s, which is no longer scraped", company, source)
		}
	}
}
