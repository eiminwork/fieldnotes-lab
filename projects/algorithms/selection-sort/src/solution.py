"""Exercise interfaces only. Write the implementation independently."""

def sort(values):
    # the tests expect non mutating
    values = values.copy()
    for i in range(len(values)-1,0,-1):
        position = i
        _max = values[i]
        for j in range(i-1, -1,-1):
            if values[j]> _max:
                position = j
                _max = values[j]
        values[position] = values[i]
        values[i] = _max
    return values

