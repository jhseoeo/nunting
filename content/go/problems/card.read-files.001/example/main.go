package main

type Loan struct {
	Title string
	Days  int
}

func main() {
	loans := []Loan{
		{"Dune", 14},
		{"Emma", 17},
	}
	sum := 0
	for _, loan := range loans {
		fee := lateFee(loan.Days)
		printLine(loan.Title, fee)
		sum += fee
	}
	printLine("total", sum)
}
