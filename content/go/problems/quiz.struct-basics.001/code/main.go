package main

import "fmt"

const vipPoints = 1000

type Member struct {
	Name   string
	Points int
	VIP    bool
}

func (m *Member) Buy(price int) {
	m.Points += price / 100
	if m.Points >= vipPoints {
		m.VIP = true
	}
}

func (m Member) PriceFor(price int) int {
	if m.VIP {
		return price * 9 / 10
	}
	return price
}

func main() {
	mina := Member{Name: "mina", Points: 700}
	fmt.Println(mina.PriceFor(50000))
	mina.Buy(50000)
	fmt.Println(mina.PriceFor(50000))
}
