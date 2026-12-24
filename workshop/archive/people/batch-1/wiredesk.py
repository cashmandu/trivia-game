# The desk: part of wire.py.
swap('  "desk": {\n', '  "desk": {\n    "art": "art/desk.png",\n')
swap('"left": { "title": "TARGET",', '"left": { "title": "TARGET", "art": "art/monitor-target.png",')
swap('"right": { "title": "BCN 23:47",', '"right": { "title": "BCN 23:47", "art": "art/monitor-map.png",')
swap('"phone": { "kind": "phone", "side": "left" }', """"phone": {
        "kind": "phone",
        "side": "left",
        "looks": {
          "resting": "art/phone.png",
          "ringing": { "art": "art/phone-ringing.png", "frames": 2, "framesPerSecond": 8 },
          "answered": "art/phone-off.png"
        }
      }""")
swap('        "art": "art/invitation-picture.png",\n', '        "art": "art/invitation-picture.png",\n        "looks": { "sealed": "art/letter.png", "read": "art/letter-read.png", "open": "art/card.png" },\n')
swap('        "pictureOf": "Lot XLIV, circled in red",\n', '        "pictureOf": "Lot XLIV, circled in red",\n        "art": "art/catalogue-picture.png",\n        "looks": { "sealed": "art/catalogue.png", "open": "art/catalogue-page.png" },\n')

# The inside of the copper bell has no gaps at the corners.
one('inside of the bell', sides={**base_thing('inside of the bell')['sides'], 'top': 'art/bell-top.png'})
