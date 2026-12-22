# Selection Sort

Independent algorithm practice.

## Independent Exercise

sort(values) returns a new ascending list of integers, retaining duplicates and leaving input unchanged. Empty input returns a new empty list. Implement the named algorithm; behavioral tests do not establish which algorithm or complexity was used.

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project selection-sort`.
A NotImplementedError means the exercise is unfinished, not passed.

## Explanation

In Selection sort we look for the biggest element, if its not the last element this element must be switched with the last element. and this continues but with (n -2),...

## Contract And Assumptions

### Input

**Type**: row: array filled with numbers

**Conditions**: Can be sorted or unsorted


### Output

**Successful**: Sorted array

**Unsuccessful**: Not applicable, the algoritm always gives a sorted array back if input is correct

### Duplicates
They get sorted aswell so you will just have [1,2,3,3,4,5] for example.

### Input modification?
The pseudocode sorts its array in place. My Python wrapper first copies the input and returns that sorted copy; the caller's list stays unchanged.
### Empty Or Invalid Input
Empty array: `[]`. Other input types are outside this exercise's contract.

## Pseudocode

**Variables**:<br>
row -> the array <br>
i -> the current index <br>
j -> index of sub array<br>
position -> current position<br>
max -> the highest element

```text
function selectionSort(row)
 for i = n - 1 ... 1 by -1 do
    position <- i
    max <- row[i]
    for j = i -1 ... 0 by -1 do
        if row[j] > max then
            position <- j
            max <- row[j]
        end if
    end for
    row[position] <- row[i]
    row[i] <- max
 end for
end function
```

## Invariant And Correctness

**Needs revision:** the input description is not an invariant. Explain what is already in its final position after each outer pass.

### Initial holding

a unsorted or sorted filled array.

### Preserving after each step

it expects that the array has elements or else its unable to sort it

### Why the result is implied

It has sorted the numbers accordingly to their value

### Termination

The first for loop makes the observed array smaller and smaller

## Manual Trace And Examples

### Typical Case

**Start**:<br>
row: [2,5,7,1,5,3]<br>

**Trace**:<br>
1 iteration: [2,5,3,1,5,7]<br>
2 iteration: [2,5,3,1,5,7]<br>
3 iteration: [2,1,3,5,5,7]<br> 
4 iteration: [2,1,3,5,5,7]<br> 
5 iteration: [1,2,3,5,5,7]
|#|i|positie|max|j|row[j]|row[positie]|row[i]|
|---|---|---|---|---|---|---|---|
|1|5|5|3|4|5| | |
|2|5|4|5| | | | |
|3|5| | |3|1| | |
|4|5| | |2|7| | |
|5|5|2|7| | | | |
|6|5| | |1|5| | |
|7|5| | |0|2| | |
|8|5| | | | |3|7|
|9|4|4|5|3|1| | |
|10|4|| |2|3| | |
|11|4|| |1|5| | |
|12|4|| |0|2| | |
|13|4|| | | |5|5|
|14|3|3|1|2|3|| |
|15|3|2|3| | || |
|16|3| | |1|5|| |
|17|3|1|5| | || |
|18|3| | |0|2|| |
|19|3| | | ||1|5|
|20|2|2|3|1|1|| |
|21|2| | |0|2|| |
|22|2| | | ||3|3|
|23|1|1|1|0|2|| |
|24|1|0|2| | || |
|25| | | | ||1|2|
**Result:** [1,2,3,5,5,7]

### Edge Or Unsuccessful Case

**Start**:
row: ["Hello","fa",2]

**Trace**:
|#|i|positie|max|j|row[j]|row[positie]|row[i]|
|---|---|---|---|---|---|---|---|
|1|2|2|2| | | | |
|2|2| | |1|"fa"| | |
ERROR

**Result**: **Error thrown**

## Time Complexity

| Case | Bound | Reason |
| --- | --- | --- |
| Best |O(n²)|Even if already sorted, it scans the remaining elements|
| Average |O(n²)|Repeatedly scans the unsorted portion of the arra|
| Worst |O(n²)|Performs the same number or comparisons regardless of order|

## Space Complexity

| Measure | Bound | Reason |
| --- | --- | --- |
| Auxiliary (Core) |O(1)|The sorting loop uses a fixed number of variables.|
| Auxiliary (Python wrapper) |O(n)|The wrapper makes a copy of the input.|
| Total |O(n)|includes the original input array|

## Edge Cases
| Case | Input | Expected behavior | Notes |
| --- | --- | --- | --- |
| Empty array | [] | [] | No iterations |
| Null array | None | Handle or raise exception | Invalid input |
| Single element | [5] | [5] | No comparisons |
| Already sorted | [1,2,3] | [1,2,3] | Still O(n²) |
| Reverse sorted | [3,2,1] | [1,2,3] | Still O(n²) |
| Duplicates | [3,1,3,2] | [1,2,3,3] | Preserve duplicates |
| Identical elements | [5,5,5] | [5,5,5] | Still O(n²) |
| Negative numbers | [3,-2,-5] | [-5,-2,3] | Correct ordering |
| Two elements | [2,1] | [1,2] | Boundary check |

## Important Notes
In the pseudocode we write ...1 but inside of the code we do 0 because when going backwards we do endpoint - 1


## References
None
