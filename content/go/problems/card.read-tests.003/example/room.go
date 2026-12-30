package main

// CanBook reports whether the room can be booked for the given minutes at once.
func CanBook(minutes int) bool {
	return minutes < 120
}
