package graphql

import (
	"encoding/base64"
	"encoding/json"
	"errors"
)

type cursorPayload struct {
	CreatedAt string `json:"createdAt"`
	ID        string `json:"id"`
}

func EncodeCursor(createdAt string, id string) string {
	bytes, _ := json.Marshal(cursorPayload{CreatedAt: createdAt, ID: id})
	return base64.RawURLEncoding.EncodeToString(bytes)
}

func DecodeCursor(cursor string) (string, string, error) {
	bytes, err := base64.RawURLEncoding.DecodeString(cursor)
	if err != nil {
		// Try standard base64 url decoding with padding if needed
		bytes, err = base64.URLEncoding.DecodeString(cursor)
		if err != nil {
			// Try standard base64 decoding
			bytes, err = base64.StdEncoding.DecodeString(cursor)
			if err != nil {
				return "", "", err
			}
		}
	}
	var payload cursorPayload
	if err := json.Unmarshal(bytes, &payload); err != nil {
		return "", "", err
	}
	if payload.CreatedAt == "" || payload.ID == "" {
		return "", "", errors.New("INVALID_CURSOR")
	}
	return payload.CreatedAt, payload.ID, nil
}
