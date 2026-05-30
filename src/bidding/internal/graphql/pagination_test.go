package graphql

import "testing"

func TestCursorRoundTrip(t *testing.T) {
	cursor := EncodeCursor("2026-05-28T10:00:00.000Z", "bid-1")
	createdAt, id, err := DecodeCursor(cursor)
	if err != nil {
		t.Fatalf("DecodeCursor returned error: %v", err)
	}
	if createdAt != "2026-05-28T10:00:00.000Z" || id != "bid-1" {
		t.Fatalf("unexpected cursor payload: %s %s", createdAt, id)
	}
}
