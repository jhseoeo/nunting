package main

// Result is the outcome for one dish.
type Result struct {
	Dish    string
	Votes   int
	Percent int
}

// count returns one Result per dish, in the order of the menu.
func count(picks map[string]string, menu []string) []Result {
	votes := map[string]int{}
	for _, dish := range picks {
		votes[dish]++
	}
	var results []Result
	for _, dish := range menu {
		results = append(results, Result{
			Dish:    dish,
			Votes:   votes[dish],
			Percent: votes[dish] * 100 / len(picks),
		})
	}
	return results
}
