package main

// TicketPrice returns the price of a movie ticket. People of 13 and over pay the adult price.
func TicketPrice(age int) int {
	if age < 13 {
		return 9000
	}
	return 14000
}
