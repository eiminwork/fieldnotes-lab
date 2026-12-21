def with_tag(tags: list[str], tag: str)-> list[str]:
    new = tags.copy()
    new.append(tag)
    return new

def add_tag_in_place(list: list[str], tag:str) -> None:
    return list.append(tag)