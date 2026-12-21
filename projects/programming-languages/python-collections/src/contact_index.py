cc = ["Ada", "Bo", "Ada", "Cy", "Bo", "Ada"]
ccu = []
ci = []
for i in range(len(cc)-1):
    if cc[i] not in ccu:
        ccu.append(cc[i])
    
    
# for i in range(len(ccu)):
#     ci.append({ccu[i]: cc.count(ccu[i])})
    
ci = {i:cc.count(i) for i in ccu}
print(ci)
print(ccu)
    
