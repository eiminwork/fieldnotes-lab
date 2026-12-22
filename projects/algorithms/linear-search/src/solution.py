"""Exercise interfaces only. Write the implementation independently."""

def search(values, target):
    i = 0
    while i < len(values) and values[i] != target:
        i = i+1
    return -1 if i == len(values) else i

def search_recursive(values, target, i = 0):
    
    return -1 if i == len(values) else i if values[i] == target else search_recursive(values,target,i+1)


