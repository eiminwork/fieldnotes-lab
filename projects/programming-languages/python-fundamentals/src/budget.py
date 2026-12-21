budget = int(input())
count = 0
total = 0
while True:
    amt = int(input())
    if amt == -1:
        break
    count += 1
    total += amt
print(count)
print(total)
print(budget - total)
print("within" if total <= budget else "over")   