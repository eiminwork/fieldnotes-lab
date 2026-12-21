def count_occurrences(values: list[int], target: int) -> int :
    return _count(values, target, 0)

def _count(values, target, i):
    if i == len(values): 
        return 0
    
    return(1 if values[i] == target else 0) + _count(values, target, i+1)