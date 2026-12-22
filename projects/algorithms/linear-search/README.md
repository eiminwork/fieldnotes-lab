# Linear Search

Independent algorithm practice.

## Independent Exercise

search(values, target) and search_recursive(values, target) return the first matching zero-based index, or -1 (also for empty input). Do not mutate input. Binary-search inputs are sorted ascending; linear-search inputs need not be sorted.

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project linear-search`.
A NotImplementedError means the exercise is unfinished, not passed.

## Explanation

Linear Search also known as Sequential Search. It looks for a target inside of a unsorted list. The elements of the array get compared to the target. THe algoritm stops when the element has been found or if the end of the array has been reached.

## Contract And Assumptions

### Input
**Type**: row: array & target: int<br>
**Conditions**: sorted or unsorted

### Output
**Successful**: Target index<br>
**Unsuccessful**: -1

### Duplicates
The first element that is equal to the target will be selected. Ignoring the elements after the initialy found element.

### Input modification?
**False**

## Pseudocode

**Variables**:<br>
row -> the array<br>
target -> the target<br>
i -> current index<br>
n ->  the length of the array<br>
index -> the index of found target

```text
function searchSequential(target, row)
 i <- 0
 while i < n and row[i] != target do
    i <- i + 1
 end while
 if i = n then
    index <- -1
 else 
    index <- i
 end if
 return index 
end function
```

## Invariant And Correctness

**Needs revision:** the input type is not the loop invariant. State what remains true about the part already checked.

### Initial holding
It holds a array that is sorted or unsorted. it is unable to hold something else.

### Preserving after each step
Each steps expects to be able to read a element in a array depending on its index so its unable to receive any other row type other than array

### Why the result is implied
**Output: -1**: It has found no element inside of the array that is equal to the target<br>
**Output: index**: It has found atleast one element inside of the array that is equal to the target


## Manual Trace And Examples

### Typical Case

**Start**:<br>
row: [9,2,5,6,1,5]<br>
target: 6

**Trace**:
|#|i|row[i]|index|
|---|---|---|---|
|1|0|9| |
|2|1|2| |
|3|2|5| |
|4|3|6|3|

**Result**:<br>
Index of target: 3


### Edge Or Unsuccessful Case

**Start**:<br>
row: [9,2,5,6,1,5]<br>
target: 4

**Trace**:
|#|i|row[i]|index|
|---|---|---|---|
|1|0|9| |
|2|1|2| |
|3|2|5| |
|4|3|6| |
|5|4|1| |
|6|5|5| |
|7|6| |-1|

**Result**:<br>
Index of target: -1

## Time Complexity

| Case | Bound | Reason |
| --- | --- | --- |
| Best | O(1)|The first element is equal to the target|
| Average |O(n)|If a successful target can be anywhere equally often, about half the elements are checked.|
| Worst |O(n)|The last element matches, or the target is absent.|

## Space Complexity

| Measure | Bound | Reason |
| --- | --- | --- |
| Auxiliary (Iterative) |O(1)|A fixed number of variables; no copied array.|
| Auxiliary (Recursive) |O(n)|One call frame per checked element in the worst case.|
| Total |O(n)|The input array contains n elements|

## Edge Cases
**Array: [2,6,7,4,8,3,6]**
|Case|Time Complexity|Target|
|---|---|---|
|Best|O(1)|2|
|Average|O(n)|4|
|Worst|O(n)|20|
|Not Found|O(n)|20|

## Important Notes

None

## References

None
