package bidding

type ValidationResult struct {
	Code           string
	CurrentPrice   float64
	MinimumNextBid float64
}

func ValidateBid(currentPrice float64, minIncrement float64, amount float64) ValidationResult {
	minimum := currentPrice + minIncrement
	if amount < minimum {
		return ValidationResult{
			Code:           "BID_TOO_LOW",
			CurrentPrice:   currentPrice,
			MinimumNextBid: minimum,
		}
	}
	return ValidationResult{}
}
