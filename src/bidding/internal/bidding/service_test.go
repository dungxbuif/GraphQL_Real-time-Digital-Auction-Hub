package bidding

import "testing"

func TestValidateBidRejectsLowAmount(t *testing.T) {
	result := ValidateBid(100, 10, 105)
	if result.Code != "BID_TOO_LOW" {
		t.Fatalf("expected BID_TOO_LOW, got %s", result.Code)
	}
	if result.MinimumNextBid != 110 {
		t.Fatalf("expected minimum next bid 110, got %.2f", result.MinimumNextBid)
	}
}

func TestValidateBidAcceptsMinimumIncrement(t *testing.T) {
	result := ValidateBid(100, 10, 110)
	if result.Code != "" {
		t.Fatalf("expected accepted validation, got %s", result.Code)
	}
}
