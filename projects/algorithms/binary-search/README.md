# Binary Search

Independent algorithm practice.

## Independent Exercise

search(values, target) and search_recursive(values, target) return the first matching zero-based index, or -1 (also for empty input). Do not mutate input. Binary-search inputs are sorted ascending; linear-search inputs need not be sorted.

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project binary-search`.
A NotImplementedError means the exercise is unfinished, not passed.

## Explanation

Binary search just like in a dictionary where you start from the middle binary search does the same. it takes the middle checks it and looks if it must look higher or lower.

## Contract And Assumptions

### Input

**Type**: row: array & target:int <br>
**Conditions**: Must be sorted row

### Output

**Successful**: Target index<br>
**Unsuccessful**: -1

### Duplicates
It returns the index of the first element that is equal to the target, Ignoring the elements after initially found element.

### Input modification?
**False**

### Empty Or Invalid Input
Empty array: `-1`. Other input types are outside this exercise's contract.

## Pseudocode

**Variables**:<br>
row -> the array<br>
target -> the target<br>
l -> array index start<br>
r -> array index end<br>
n -> the length of the array<br>
m -> the middle of the current array<br>
index -> the index of the found target

This pseudocode assumes a nonempty array. My Python functions also handle `[]`.

```text
function binarySearch(target, row)
 l <- 0
 r <- n - 1
 while l != r do          || Until one element over
    m <- (l+r)//2    
    if row[m] < target then
        l <- m + 1
    else
        r <- m
    end if
 end while
 if row[l] = target then
    index <- l
 else 
    index <- -1
 end if
 return index
end function
```

## Invariant And Correctness

**Needs revision:** sorted input is a precondition, not the loop invariant.

### Initial holding
It holds an array that MUST be sorted.

### Preserving after each step
Each step expects the array to be sorted from small to big or else the algoritm would not work as it should 

### Why the result is implied
**Output: -1**: It has found no element inside of the array that is equal to the target<br>
**Output: index**: It has found atleast one element inside of the array that is equal to the target

### Termination
The search interval gets smaller until l = r. The original array does not shrink.
## Manual Trace And Examples

### Typical Case

**Start**:<br>
row: [1,2,3,4,5,6,7,8,9,10]<br>
target: 3

**Trace**:
|#|l|r|m|row[m]|row[l]|index|
|---|---|---|---|---|---|---|
|1|0|9|4|5| | |
|2|0|4|2|3| | |
|3|0|2|1|2| | |
|4|2|2| | |3|2|

**Result**:
Index of target: 2

### Edge Or Unsuccessful Case

**Start**:
row: [1,2,3,4,5,6,7,8,9,10]<br>
target: 11

**Trace**:
<!-- Rename the columns for this algorithm: indices, frontier, links, stack, etc. -->

|#|l|r|m|row[m]|row[l]|index|
|---|---|---|---|---|---|---|
|1|0|9|4|5| | |
|2|5|9|7|8| | |
|3|8|9|8|9| | |
|4|9|9| | |10|-1|

**Result**:
Index of target: -1

## Time Complexity

| Case | Bound | Reason |
| --- | --- | --- |
| Best |O(log n)|This version keeps narrowing to one candidate, even after a middle match. A single-element input is constant work.|
| Average |O(Log n)|The search space is halved at each iteration until the target is found.|
| Worst |O(Log n)|The target is found at the last possible iteration or does not exist.|

## Space Complexity

| Measure | Bound | Reason |
| --- | --- | --- |
| Auxiliary (Iterative) | O(1)|Uses a fixed number of variables (left, right, mid), regardless of the input size.|
| Auxiliary (Recursive) | O(log n)|Each recursive call halves the search space, resulting in a call stack of logarithmic depth.|
| Total |O(n)|The input array contains n elements and dominates the auxiliary space in both implementations.|

## Edge Cases
| Case | Input (array, target) | Expected behavior | Notes |
| --- | --- | --- | --- |
| Empty array | [], 5 | -1 | No elements |
| Null array | None, 5 | Outside contract | No validation guarantee |
| Single element | [5], 5 | 0 | Best case |
| Single element, absent | [3], 5 | -1 | Not found |
| First element | [1,3,5], 1 | 0 | Lower boundary |
| Last element | [1,3,5], 5 | 2 | Upper boundary |
| Middle element | [1,3,5], 3 | 1 | This version does not exit at the first middle match |
| Missing target | [1,3,5], 4 | -1 | O(log n) worst case |
| Duplicates | [1,3,3,5], 3 | 1 | First matching index |
| Two elements | [1,3], 3 | 1 | Off-by-one errors |
| Unsorted array | [5,1,3], 1 | Undefined result | Must be sorted |
| Large array | Large indices | Correct index | Python integers do not have fixed-width midpoint overflow |

## Important Notes
None

## References
None
