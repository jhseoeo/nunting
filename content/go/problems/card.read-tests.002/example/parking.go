package main

// ParkingFee returns the fee for the minutes parked.
func ParkingFee(minutes int) int {
	if minutes <= 30 {
		return 0
	}
	return (minutes - 30) / 10 * 1000
}
