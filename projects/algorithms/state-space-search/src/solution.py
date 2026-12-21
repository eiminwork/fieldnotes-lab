"""Exercise interfaces only. Write the implementation independently."""

class Problem:
    def __init__(self, initial, actions, transition, goal_test, cost):
        raise NotImplementedError("Implement independently")

    def successors(self, state):
        raise NotImplementedError("Implement independently")

    def is_goal(self, state):
        raise NotImplementedError("Implement independently")
