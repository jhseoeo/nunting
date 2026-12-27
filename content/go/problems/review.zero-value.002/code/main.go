package main

import "fmt"

type Order struct {
	Name string
	Item string
}

type Bill struct {
	Name string
	Won  int
}

func splitBill(prices map[string]int, orders []Order) ([]Bill, []string) {
	var bills []Bill
	var unknown []string
	rows := make(map[string]int)
	for _, o := range orders {
		row := rows[o.Name]
		if row == 0 {
			bills = append(bills, Bill{Name: o.Name})
			row = len(bills) - 1
			rows[o.Name] = row
		}
		price, ok := prices[o.Item]
		if !ok {
			unknown = append(unknown, o.Item)
			continue
		}
		bills[row].Won += price
	}
	return bills, unknown
}

func main() {
	prices := map[string]int{"songpyeon": 8000, "injeolmi": 6000, "sikhye": 0}
	bills, unknown := splitBill(prices, []Order{
		{Name: "hana", Item: "songpyeon"},
		{Name: "joon", Item: "injeolmi"},
		{Name: "joon", Item: "yakgwa"},
	})
	fmt.Println(bills, unknown)
}
