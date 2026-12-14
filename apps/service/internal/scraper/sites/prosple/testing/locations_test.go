package prosple

import (
	"reflect"
	"strings"
	"testing"

	"github.com/monashcoding/mploy-golang-core/internal/models"
	"github.com/monashcoding/mploy-golang-core/internal/scraper/sites/prosple"
)

// The geoAddresses below are copied from a live Prosple response (Dec 2026),
// after Prosple removed physicalLocations from the Opportunity type.
func geo(label, country, region, locality string) prosple.GeoAddress {
	return prosple.GeoAddress{Label: label, Country: country, Region: region, Locality: locality}
}

func TestProspleLocationsFromGeoAddresses(t *testing.T) {
	cases := []struct {
		name  string
		title string
		geo   []prosple.GeoAddress
		want  []models.LocationType
	}{
		{
			name:  "several cities collapse to their states",
			title: "Data Analysts, Geospatial Analysts, Data Managers",
			geo: []prosple.GeoAddress{
				geo("Canberra, ACT, Australia", "Australia", "Australian Capital Territory", "Canberra"),
				geo("Newcastle, NSW, Australia", "Australia", "New South Wales", "Newcastle"),
				geo("Sydney, NSW, Australia", "Australia", "New South Wales", "Sydney"),
			},
			want: []models.LocationType{models.ACT, models.NSW},
		},
		{
			name:  "street address uses the region",
			title: "Junior DevOps Engineer",
			geo: []prosple.GeoAddress{
				geo("121 Castlereagh Street, Sydney, NSW, Australia", "Australia", "New South Wales", "Sydney"),
			},
			want: []models.LocationType{models.NSW},
		},
		{
			name:  "small town still maps through its region",
			title: "Vacation Student - Software Engineer",
			geo: []prosple.GeoAddress{
				geo("Banksiadale, WA, Australia", "Australia", "Western Australia", "Banksiadale"),
			},
			want: []models.LocationType{models.WA},
		},
		{
			name:  "nationwide address has no region",
			title: "Australian Opportunities & Internships",
			geo:   []prosple.GeoAddress{geo("Australia", "Australia", "", "")},
			want:  []models.LocationType{models.AUSTRALIA},
		},
		{
			name:  "nationwide beside a state is dropped",
			title: "Graduate Program",
			geo: []prosple.GeoAddress{
				geo("Australia", "Australia", "", ""),
				geo("Sydney, NSW, Australia", "Australia", "New South Wales", "Sydney"),
			},
			want: []models.LocationType{models.NSW},
		},
		{
			name:  "no addresses at all is unknown",
			title: "Student Intern, AI Agent Developer and Sales Enablement",
			geo:   nil,
			want:  []models.LocationType{models.OTHERS},
		},
		{
			name:  "overseas place sharing an Australian name is not Australian",
			title: "Software Intern",
			geo: []prosple.GeoAddress{
				geo("Victoria, British Columbia, Canada", "Canada", "British Columbia", "Victoria"),
			},
			want: []models.LocationType{models.OTHERS},
		},
		{
			name:  "missing country still finds the state",
			title: "Graduate Developer",
			geo:   []prosple.GeoAddress{geo("Sydney, NSW, Australia", "", "New South Wales", "Sydney")},
			want:  []models.LocationType{models.NSW},
		},
		{
			name:  "country code AU counts as Australia",
			title: "Graduate Developer",
			geo:   []prosple.GeoAddress{geo("Perth, WA, AU", "AU", "Western Australia", "Perth")},
			want:  []models.LocationType{models.WA},
		},
		{
			name:  "country code AUS counts as Australia",
			title: "Graduate Developer",
			geo:   []prosple.GeoAddress{geo("Melbourne, VIC, AUS", "AUS", "Victoria", "Melbourne")},
			want:  []models.LocationType{models.VIC},
		},
		{
			name:  "unrecognised region falls back to locality",
			title: "Graduate Developer",
			geo:   []prosple.GeoAddress{geo("Hobart", "Australia", "Tas.", "Hobart")},
			want:  []models.LocationType{models.TAS},
		},
		{
			name:  "unrecognised region and locality fall back to label",
			title: "Graduate Developer",
			geo:   []prosple.GeoAddress{geo("Somewhere, TAS, Australia", "Australia", "Tas.", "Somewhere")},
			want:  []models.LocationType{models.TAS},
		},
		{
			name:  "label's state wins over a town name several states share",
			title: "Graduate Developer",
			geo:   []prosple.GeoAddress{geo("Richmond, NSW, Australia", "Australia", "N.S.W.", "Richmond")},
			want:  []models.LocationType{models.NSW},
		},
		{
			name:  "Australian town named after an overseas city keeps its state",
			title: "Graduate Developer",
			geo:   []prosple.GeoAddress{geo("Toronto, NSW, Australia", "", "New South Wales", "Toronto")},
			want:  []models.LocationType{models.NSW},
		},
		{
			name:  "unmappable place with no country is not assumed Australian",
			title: "Graduate Developer",
			geo:   []prosple.GeoAddress{geo("Wellington", "", "", "Wellington")},
			want:  []models.LocationType{models.OTHERS},
		},
		{
			name:  "APAC country maps to APAC",
			title: "Technology Graduate",
			geo:   []prosple.GeoAddress{geo("Singapore", "Singapore", "", "Singapore")},
			want:  []models.LocationType{models.APAC},
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, err := prosple.ProspleLocationsToMPLOYLocationTypes(prosple.Opportunity{Title: tc.title, GeoAddresses: tc.geo})
			if err != nil {
				t.Fatalf("unexpected error: %v", err)
			}
			if !reflect.DeepEqual(got, tc.want) {
				t.Errorf("got %v, want %v", got, tc.want)
			}
		})
	}
}

// Prosple answers the whole query with HTTP 400 if it names a single field the
// schema no longer has, so a removed field silently stops every Prosple listing.
func TestGraphQLQueryUsesCurrentLocationFields(t *testing.T) {
	query := prosple.GetGraphQlQuery()
	for _, removed := range []string{"physicalLocations", "locationDescription"} {
		if strings.Contains(query, removed) {
			t.Errorf("query still asks for %q, which Prosple removed", removed)
		}
	}
	if !strings.Contains(query, "geoAddresses") {
		t.Error("query does not ask for geoAddresses")
	}
}
