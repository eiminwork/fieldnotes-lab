class CourseKey:
    def __init__(self, code:str):
        self.code = code
    
    def __eq__(self,other):
        if  not isinstance(other,CourseKey): return NotImplemented
        return self.code == other.code
    
    def __hash__(self):
        return hash(self.code)