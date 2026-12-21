# Python Object-Oriented Programming Basics

Prerequisites: [Functions](../python-functions/README.md) and Collections.

## Lesson: Class, Instance And self

```python
class Label:
    def __init__(self, text: str):
        self.text = text

    def render(self) -> str:
        return f"[{self.text}]"

label = Label("draft")
print(label.render())       # [draft]
```

A class describes a kind of object; `Label("draft")` constructs an instance.
`__init__` initializes that instance. `self` is the explicit first parameter for
an instance method; Python supplies the instance when you call `label.render()`.
`self.text` is an attribute on the instance, not a local variable that disappears
when initialization returns. A method is a function associated with the class.
You do not write `new` as in Java/JavaScript.

Create two instances and draw them. They have separate `self.text` attributes.
A mutable class attribute, however, can be shared accidentally by every instance;
initialize per-instance mutable state inside `__init__` instead. Python does not
make an attribute private just because it has a leading underscore; that spelling
primarily communicates an internal-use convention.

## Lesson: References, None And Composition

`other = label` creates another reference to the same instance, not a copy.
Mutating that instance through one reference is visible through the other.
`None` represents an absent value; compare it with `is None`, not with the text
`"None"`. Do not assume every method returns the object it changes.

Composition means an object holds references to other objects: a plan can hold
cards. Decide whether it stores the original card or a copy; they are different
contracts. Inheritance means a class is a subtype: `class SpecialLabel(Label):`
inherits behavior. `super().__init__(...)` can initialize its base part. Prefer
composition for "has-a" relationships instead of using inheritance just to reuse code.

## Lesson: Equality And Hashing

`a is b` asks whether two references identify the same object. `a == b` asks
whether their values compare equal. By default, ordinary user-defined objects
compare by identity; `__eq__(self, other)` can define meaningful value equality.
For unsupported other types, returning `NotImplemented` lets Python handle the
other comparison route; it is not the same as raising an exception.

Dictionary keys and set members require a stable hash. If two objects compare
equal, their hashes must be equal, but equal hashes do not imply equal objects.
Defining `__eq__` without an appropriate `__hash__` normally makes instances
unhashable. Do not mutate equality/hash-relevant state while an object is a key.
This is a Python object protocol lesson, not designing a custom hashing algorithm.

**Predict first:** can two separately constructed labels contain the same text
while `is` is false? What extra behavior would be needed to make `==` compare
their text rather than identity?

References: [Classes](https://docs.python.org/3/tutorial/classes.html),
[data model](https://docs.python.org/3/reference/datamodel.html).
