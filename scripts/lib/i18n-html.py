"""Read HTML documents from stdin and emit their text, attributes and parent links."""
import json
import sys
from html.parser import HTMLParser


class Page(HTMLParser):
    void = set("area base br col embed hr img input link meta param source track wbr".split())

    def __init__(self):
        super().__init__()
        self.nodes = []
        self.stack = []

    def handle_starttag(self, tag, attrs):
        parent = self.stack[-1] if self.stack else None
        self.nodes.append(dict(tag=tag, attrs=dict(attrs), text="", parent=parent))
        if tag not in self.void:
            self.stack.append(len(self.nodes) - 1)

    def handle_endtag(self, tag):
        for index in reversed(range(len(self.stack))):
            if self.nodes[self.stack[index]]["tag"] == tag:
                del self.stack[index:]
                break

    def handle_data(self, text):
        if self.stack:
            self.nodes[self.stack[-1]]["text"] += text


def parse(html):
    page = Page()
    page.feed(html)
    page.close()
    return page.nodes


json.dump([parse(html) for html in json.load(sys.stdin)], sys.stdout)
