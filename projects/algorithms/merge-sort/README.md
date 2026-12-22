# Merge Sort

Independent algorithm practice.

## Independent Exercise

sort(values) returns a new ascending list of integers, retaining duplicates and leaving input unchanged. Empty input returns a new empty list. Implement the named algorithm; behavioral tests do not establish which algorithm or complexity was used.

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project merge-sort`.
A NotImplementedError means the exercise is unfinished, not passed.

## Explanation

Sorting an array with the merge sort algoritm is a bit complexer but its very efficient. First we split an array in 2 sub arrays and then we sort the first and second half and after that we merge them into one sorted array.

## Contract And Assumptions

### Input

**Type**: row: array

**Conditions**: Can be sorted or unsorted


### Output

**Successful**: Sorted array

**Unsuccessful**: Not applicable, the algoritm always returns a sorted array back if input is correct.

### Duplicates
They get sorted aswell so you will have [1,2,3,3,4,5] for example.

### Input modification?
My Python wrapper copies the input, sorts that copy and returns it. The caller's list stays unchanged.

### Empty Or Invalid Input
Empty array: `[]`. Other input types are outside this exercise's contract.

## Pseudocode

**Variables**:<br>
row -> the array<br>
begin -> start position in array<br>
end -> end position in array<br>
middle -> center position in array<br>
i -> counter that runs left sub array<br>
j -> counter that runs right sub array<br>
k -> counter that runs the temp array tempa<br>
tempa -> temporary helping array

My code creates one temporary buffer before recursion and reuses it. The buffer lifetime still needs to be made explicit in this pseudocode.

```text
function mergeSort(row)
 mergeSortRecursive(row,0,n-1)
end function

function mergeSortRecursive(row,begin,end)
 if begin < end
    middle <- (begin+end)//2
    mergeSortRecursive(row, begin, middle)
    mergeSortRecursive(row, middle+1, end)
    merge(row, begin, middle, end)
 end if
end function

function merge(row, begin, middle, end)
 i <- begin
 j <- middle +1
 k <- i
 tempa <- new array[n]
 while i <= middle and j <= end do
    if row[i] <= row[j] then
        tempa[k] <- row[i]
        i <- i + 1
    else
        tempa[k] <- row[j]
        j <- j + 1
    end if
    k <- k +1
 end while
 if i> middle then
    while j <= end do
        tempa[k] <- row[j]
        j <- j + 1
        k <- k + 1
    end while
 else
    while i <= middle do
        tempa[k] <- row[i]
        i <- i + 1
         k <- k + 1
    end while
  end if
 for k = begin ... end do
  row[k] <- tempa[k]
 end for
end function
```

## Invariant And Correctness

**Needs revision:** the input description is not a correctness argument. Explain the recursive assumption and what remains true during merging.

### Initial holding

a unsorted or sorted filled array

### Preserving after each step

it expects that the array has elements or else its unable to sort it

### Why the result is implied

It has sorted the numbers accordingly to their value

### Termination

<!-- Explain why recursive ranges get smaller and why the merge loops finish. -->

## Manual Trace And Examples

### Typical Case

**Start**: row: [8,3,2]

**Trace**:

| # | function | begin | end | middle | i | j | k | tempa | row |
|---|---|---|---|---|---|---|---|---|---|
| 1 | ms | 0 | 2 | | | | | | [8,3,2] |
| 2 | msr | 0 | 2 | 1 | | | | | |
| 3 | msr | 0 | 1 | 0 | | | | | |
| 4 | msr | 0 | 0 | | | | | | |
| 5 | msr | 1 | 1 | | | | | | |
| 6 | merge | 0 | 1 | 0 | 0 | 1 | 0 | [—,—,—] | |
| 7 | merge | 0 | 1 | 0 | 0 | 2 | 1 | [3,—,—] | |
| 8 | merge | 0 | 1 | 0 | 1 | 2 | 2 | [3,8,—] | |
| 9 | Copy back | 0 | 1 | 0 | | | 0 | | [3,3,2] |
| 10 | Copy back | 0 | 1 | 0 | | | 1 | | [3,8,2] |
| 11 | msr | 2 | 2 | | | | | | |
| 12 | merge | 0 | 2 | 1 | 0 | 2 | 0 | [—,—,—] | |
| 13 | merge | 0 | 2 | 1 | 0 | 3 | 1 | [2,—,—] | |
| 14 | merge | 0 | 2 | 1 | 1 | 3 | 2 | [2,3,—] | |
| 15 | merge | 0 | 2 | 1 | 2 | 3 | 3 | [2,3,8] | |
| 16 | Copy back | 0 | 2 | 1 | | | 0 | | [2,8,2] |
| 17 | Copy back | 0 | 2 | 1 | | | 1 | | [2,3,2] |
| 18 | Copy back | 0 | 2 | 1 | | | 2 | | [2,3,8] |

**Result**: [2,3,8]


## Time Complexity
| Case | Bound | Reason |
| --- | --- | --- |
| Best | O(n log n) | Even a sorted array is split and merged. |
| Average | O(n log n) | Log n recursion levels with n work per level. |
| Worst | O(n log n) | The same splitting and merging process is required. |

## Space Complexity

| Measure | Bound | Reason |
| --- | --- | --- |
| Auxiliary | O(n) | Temporary array of n elements and O(log n) recursion stack. |
| Total | O(n) | Original array, temporary array and recursion stack. |

## Edge Cases

## Important Notes
None

## References
None
