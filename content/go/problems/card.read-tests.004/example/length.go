package main

import (
	"errors"
	"strconv"
	"strings"
)

// ParseLength turns a video length such as "1:30" into seconds.
func ParseLength(text string) (int, error) {
	before, after, ok := strings.Cut(text, ":")
	if !ok {
		return 0, errors.New("no colon in the length")
	}
	minutes, err := strconv.Atoi(before)
	if err != nil {
		return 0, err
	}
	seconds, err := strconv.Atoi(after)
	if err != nil {
		return 0, err
	}
	return minutes + seconds, nil
}
