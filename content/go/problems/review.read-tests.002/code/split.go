package main

import "errors"

// Split returns what each person pays, rounded up to 100 won.
func Split(total, people int) (int, error) {
	if people <= 0 {
		return 0, errors.New("no people to split between")
	}
	unit := people * 100
	return (total + unit - 1) / unit * 100, nil
}
