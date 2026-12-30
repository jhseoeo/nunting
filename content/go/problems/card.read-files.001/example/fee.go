package main

const (
	freeDays  = 14
	feePerDay = 100
)

// lateFee returns the fee for a book kept for the given days.
func lateFee(days int) int {
	if days <= freeDays {
		return 0
	}
	return (days - freeDays) * feePerDay
}
