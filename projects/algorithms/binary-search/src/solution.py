"""Exercise interfaces only. Write the implementation independently."""

def search(values, target):
    if not values: 
        return -1
    l = 0
    r = len(values) -1
    while l != r:
        m = (l+r) //2
        if values[m] < target:
            l = m + 1
        else:
            r = m
    return l if values[l] == target else -1

def search_recursive(values, target, l = 0, r = None):
    if not values: 
     return -1
    if r == None: r = len(values) -1
    if l != r:
        m = (l+r) //2
        if values[m]< target:
            return search_recursive(values,target,m+1,r) 
        else:
            return search_recursive(values,target,l,m)
    return l if values[l] == target else -1
        

print(search([1,2,3,4,5],5))
print(search_recursive([1,2,3,4,5],5))