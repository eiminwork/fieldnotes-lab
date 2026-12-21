

from study_card import StudyCard
class StudyPlan:
    
    def __init__(self):
        self.plan = [StudyCard]
    
    def add(self, card: StudyCard ) -> None:
        return self.plan.append(card)
        
    def first_pending(self) -> StudyCard | None:
        for s in self.plan:
            if s.done == False: return s
        return None

class ReviewCard(StudyCard):
    def describe(self)-> str:
        return f"REVIEW {super().describe()}"