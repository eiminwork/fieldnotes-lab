# Bubble Sort

Independent algorithm practice.

## Independent Exercise

sort(values) returns a new ascending list of integers, retaining duplicates and leaving input unchanged. Empty input returns a new empty list. Implement the named algorithm; behavioral tests do not establish which algorithm or complexity was used.

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project bubble-sort`.
A NotImplementedError means the exercise is unfinished, not passed.

## Explanation

Bubble sort repeatedly compares adjacent elements and swaps them if they are in the wrong order. In your implementation, the smallest remaining element moves toward the beginning of the array during each outer iteration.

Unlike insertion sort, bubble sort uses adjacent swaps rather than inserting an element into the sorted portion.

## Contract And Assumptions

### Input

**Type**: row: array filled with numbers

**Conditions**: Can be sorted or unsorted

### Output

**Successful**: Sorted array <br>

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
j -> the correct position index

```text
function bubbleSort(row)
 for i = 0 ... n - 2 do
    for j = n - 1 ... i + 1 by -1 do
        if row[j - 1] > row[j] then
            exchange row[j - 1] and row[j]
        end if
    end for
 end for
end function 
```

## Invariant And Correctness

### Initial holding
The sorted portion is empty, so the invariant holds.

### Preserving after each step
Each outer iteration moves the smallest remaining element
to position i, extending the sorted portion by one element.

### Why the result is implied
After n-1 iterations, all elements are in ascending order.

### Termination
Both loops have finite bounds. The unsorted portion
decreases by one element after every outer iteration.

## Manual Trace And Examples

### Typical Case

**Start**:
row: [5,2,7,1] <br>
**Trace**:<br>
|#|i|j|row[j-1]|row[j]|Array|
|---|---|---|---|---|---|
|1|0|3|7|1|
|2| | |1|7| [5,2,1,7]
|3| |2|2|1|
|4| | |1|2| [5,1,2,7]
|5| |1|5|1|
|6| | |1|5| [1,5,2,7]
|7|1|3|2|7|
|8| |2|5|2|
|9| | |2|5| [1,2,5,7]
|10|2|3|5|7|


**Result**: [1,2,5,7]



## Time Complexity

| Case | Bound | Reason |
| --- | --- | --- |
| Best | O(n²) | All comparisons are performed, even if the array is sorted. |
| Average | O(n²) | All comparisons are performed, with additional swaps. |
| Worst | O(n²) | A reverse-sorted array requires the maximum number of swaps. |
## Space Complexity

| Measure | Bound | Reason |
| --- | --- | --- |
| Auxiliary (Core) | O(1) | The swapping loop uses a fixed number of variables. |
| Auxiliary (Python wrapper) | O(n) | The wrapper makes a copy of the input. |
| Total | O(n) | Includes the original input array of n elements. |

## Edge Cases

| Case | Input | Expected behavior | Notes |
| --- | --- | --- | --- |
| Empty array | [] | [] | No iterations |
| Single element | [5] | [5] | No comparisons |
| Already sorted | [1,2,3] | [1,2,3] | No swaps |
| Reverse sorted | [3,2,1] | [1,2,3] | Maximum swaps |
| Duplicates | [3,1,3,2] | [1,2,3,3] | Stable ordering |
| Identical elements | [5,5,5] | [5,5,5] | No swaps |
| Negative numbers | [3,-2,-5] | [-5,-2,3] | Correct ordering |
| Two elements | [2,1] | [1,2] | Boundary check |
| Mixed data types | ["Hello",2] | TypeError | Incompatible comparison |
| Null input | None | Outside contract | No validation guarantee |
## Important Notes

None

## References

None
