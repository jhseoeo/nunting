package main

// CanBorrow reports whether someone who has the given number of books can borrow one more.
func CanBorrow(books int, overdue bool) bool {
	if overdue {
		return false
	}
	return books < 5
}
