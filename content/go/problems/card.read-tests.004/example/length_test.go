package main

import "testing"

func TestParseLength(t *testing.T) {
	_, err := ParseLength("1:30")
	if err != nil {
		t.Fatal(err)
	}
}

func TestParseLengthBad(t *testing.T) {
	_, err := ParseLength("abc")
	if err == nil {
		t.Fatal("want an error for abc")
	}
}
