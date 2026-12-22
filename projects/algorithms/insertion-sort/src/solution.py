"""Exercise interfaces only. Write the implementation independently."""

def sort(values):
    values = values.copy()
    for i in range(1, len(values) ):
        x = values[i]
        j = i
        while j > 0 and x < values[j-1]:
            values[j] = values[j-1]
            j -=1
        values[j] = x
    return values

 