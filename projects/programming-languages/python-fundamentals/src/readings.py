sentinel =int(input())
total = 0
count =0 
while(sentinel != -1 | count <= 1000):
    count += 1
    total += sentinel
    sentinel = int(input())

print(count)
print(total)