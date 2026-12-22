"""Exercise interfaces only. Write the implementation independently."""

def sort(values):
    row = values.copy()
    tempa = [None] * len(row)

    mergeSortRecursive(row, 0, len(row) - 1, tempa)

    return row


def mergeSortRecursive(row, begin, end, tempa):
    if begin < end:
        middle = (begin + end) // 2

        mergeSortRecursive(row, begin, middle, tempa)
        mergeSortRecursive(row, middle + 1, end, tempa)

        merge(row, begin, middle, end, tempa)


def merge(row, begin, middle, end, tempa):
    i = begin
    j = middle + 1
    k = begin

    while i <= middle and j <= end:
        if row[i] <= row[j]:
            tempa[k] = row[i]
            i += 1
        else:
            tempa[k] = row[j]
            j += 1
        k += 1

    while i <= middle:
        tempa[k] = row[i]
        i += 1
        k += 1

    while j <= end:
        tempa[k] = row[j]
        j += 1
        k += 1

    for k in range(begin, end + 1):
        row[k] = tempa[k]