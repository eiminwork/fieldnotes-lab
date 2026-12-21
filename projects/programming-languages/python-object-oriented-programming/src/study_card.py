class StudyCard:
    def __init__(self, title: str):
        self.title = title
        self.done = False
    
    def mark_done(self) -> None:
        self.done = True
    
    def done(self):
        return self.done
    
    def describe(self) -> str:
        
       return f"{"DONE" if self.done else "TODO"}: {self.title.strip()}"
    
    