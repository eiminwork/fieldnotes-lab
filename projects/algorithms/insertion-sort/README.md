# Insertion Sort

Independent algorithm practice.

## Independent Exercise

sort(values) returns a new ascending list of integers, retaining duplicates and leaving input unchanged. Empty input returns a new empty list. Implement the named algorithm; behavioral tests do not establish which algorithm or complexity was used.

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project insertion-sort`.
A NotImplementedError means the exercise is unfinished, not passed.

## Explanation

Insertion Sort also known as card sort. We start with the second card and then we check ifthis card needs to come infront of the first card or not. After that we take the next card and place them directly on the correct position depending on the last cards and we continue untill the cards are all on the correct location.

## Contract And Assumptions

### Input

**Type**: row: array filled with numbers <br>

**Conditions**: Can be sorted or unsorted

### Output

**Successful**: Sorted array<br>

**Unsuccessful**: Not applicable, the algoritm always returns a sorted array back if input is correct

### Duplicates
They get sorted aswell so you will just have [1,2,3,3,4,5] for example.

### Input modification?
The pseudocode sorts its array in place. My Python wrapper first copies the input and returns that sorted copy; the caller's list stays unchanged.

### Empty Or Invalid Input
Empty array: `[]`. Other input types are outside this exercise's contract.

## Pseudocode

**Variables**:<br>
row -> the array<br>
i -> the current index<br>
x -> the element that needs to be inserted<br>
j -> the correct possition for x

```text
function cardSort(row)
 for i = 1 ... n-1 do
    x <- row[i]
    j <- i
    while j > 0 and x < row[j-1] do
        row[j] <- row[j-1]
        j <- j -1
    end while
    row[j] <- x
 end for
end function
```

## Invariant And Correctness

**Needs revision:** the input description is not an invariant. Explain which portion is sorted before and after each insertion.

### Initial holding

a unsorted or sorted filled array.

### Preserving after each step

it expects that the array has elements or else its unable to sort it

### Why the result is implied

It has sorted the numbers accordingly by their value

### Termination

The first for loop makes the observed array smaller and smaller

## Manual Trace And Examples

### Typical Case

**Start**:<br>
row: [5,2,7,1] <br>

**Trace**:<br>
1 iteration: [2,5,7,1]<br>
2 iteration: [2,5,7,1]<br>
3 iteration: [1,2,5,7]
|#|i|x|j|row[j-1]|row[j]|
|---|---|---|---|---|---|
|1|1|2|1|5| |
|2| | |0| |5|
|3| | | | |2|
|4|2|7|2|5| |
|5| | | | |7|
|6|3|1|3|7| |
|7| | |2| |7|
|8| | |1| |5|
|9| | |0| |2|
|10|| | | |1|

**Result**: [1,2,5,7]

## Time Complexity
| Case | Bound | Reason |
| --- | --- | --- |
| Best | O(n) | Array is already sorted. The outer loop runs n-1 times without shifting elements. |
| Average | O(n²) | Each element may need to shift through roughly half of the sorted portion. |
| Worst | O(n²) | Array is sorted in descending order. Each element must shift through the entire sorted portion. |

## Space Complexity
| Measure | Bound | Reason |
| --- | --- | --- |
| Auxiliary (Core) | O(1) | The insertion loop uses a fixed number of variables. |
| Auxiliary (Python wrapper) | O(n) | The wrapper makes a copy of the input. |
| Total | O(n) | Includes the original input array of n elements. |

## Edge Cases
| Case | Input | Expected behavior | Notes |
| --- | --- | --- | --- |
| Empty array | [] | [] | No iterations |
| Single element | [5] | [5] | No comparisons |
| Already sorted | [1,2,3] | [1,2,3] | Best case O(n) |
| Reverse sorted | [3,2,1] | [1,2,3] | Worst case O(n²) |
| Duplicates | [3,1,3,2] | [1,2,3,3] | Stable ordering |
| Identical elements | [5,5,5] | [5,5,5] | No shifts |
| Negative numbers | [3,-2,-5] | [-5,-2,3] | Correct ordering |
| Two elements | [2,1] | [1,2] | Boundary check |
| Mixed data types | ["Hello",2] | TypeError | Incompatible comparison |
| Null input | None | Outside contract | No validation guarantee |
## Important Notes
The pseudocode says from 1 to n-1 but in the code it is n because when you go forward you do endpoint + 1
## References
None
