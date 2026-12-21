"""Exercise interfaces only. Write the implementation independently."""

class LinearProbingTable:
    def __init__(self, capacity=8, hash_function=hash):
        raise NotImplementedError("Implement independently")

    def set(self, key, value):
        raise NotImplementedError("Implement independently")

    def get(self, key):
        raise NotImplementedError("Implement independently")

    def remove(self, key):
        raise NotImplementedError("Implement independently")

    def __len__(self):
        raise NotImplementedError("Implement independently")
