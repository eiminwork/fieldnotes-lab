"""Exercise interfaces only. Write the implementation independently."""

def sort(values):
    values = values.copy()
    for i in range(len(values) -1):
        for j in range(len(values)-1, i , -1):
            if values[j-1] > values[j]:
                temp = values[j]
                values[j] = values[j-1]
                values[j-1] = temp
    return values
    

arr = [9,5,1,6,2]

print(sort(arr))