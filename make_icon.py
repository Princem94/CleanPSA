from PIL import Image, ImageDraw

S = 512
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# Deep teal rounded background (#153A4C)
d.rounded_rectangle([24, 24, S-24, S-24], radius=110, fill="#153A4C")

# Soft off-white document sheet (#EFEFEF)
d.rounded_rectangle([136, 108, S-136, S-108], radius=24, fill="#EFEFEF")

# Gutter ticks & code lines (#494949 & teal accent)
lines = [
    (185, 110, "#494949"), (185, 155, "#494949"),
    (205, 120, "#494949"), (205, 150, "#494949"),
    (205, 130, "#494949"), (185, 85,  "#494949"),
    (185, 115, "#494949"), (205, 140, "#494949"),
    (205, 130, "#494949"), (185, 105, "#494949")
]

for i, (x, w, col) in enumerate(lines):
    y = 142 + i * 23
    d.rounded_rectangle([156, y, 170, y+7], radius=3, fill="#A8B5BC")
    d.rounded_rectangle([x, y, x+w, y+8], radius=4, fill=col)

# Cursor accent bar
d.rounded_rectangle([185, 186, 192, 212], radius=3, fill="#2A9D8F")

img.save("icon.png", "PNG")
print("Generated icon.png successfully!")
