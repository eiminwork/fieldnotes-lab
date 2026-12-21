import copy
original =[["draft"], ["review"]]
alias = original
#shallow
shallow = copy.copy(original)
# deep
deep = copy.deepcopy(original)
print(original)
print(alias)
print(shallow)
print(deep)
