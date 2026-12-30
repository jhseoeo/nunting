package main

import "fmt"

type Coupon struct {
	Stamps int
}

func (c *Coupon) Add(n int) {
	c.Stamps += n
}

func (c Coupon) Left() int {
	return 10 - c.Stamps
}

func main() {
	var coupon Coupon
	coupon.Add(3)
	coupon.Add(4)
	fmt.Println(coupon.Stamps, coupon.Left())
}
