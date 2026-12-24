"""Everyone: which views, how tall, where the head is (896 x 504 units)."""
OPTIONS = {
 ('03','raise'): dict(open_at=[(647,112)], thicken=[((630,86,649.5,103.5), lambda L,a,b: (b>14)&(a<11)&(L<72)&(L>22), 1)]),
 ('03','reach'): dict(erase=[[(840.5,177),(850,170),(856,205),(859,219),(850.5,208),(846.5,197.5),(843.5,186)],(844,240,853,260),(842,252,860,430)]),
 ('04','reach'): dict(erase=[(864,254.6,897,264),(836,251.5,849,262),(864.5,251.4,868,264)]),
 ('10','bidder-3'): dict(erase=[(318,186,326,208)], open_at=[(416,273.3)]),
 ('03','stand'): dict(open_at=[(54,209.3)]), ('03','back'): dict(open_at=[(568,239.3)]), ('04','back'): dict(open_at=[(470.7,293.3)]),
 ('06','stand'): dict(open_at=[(120,230.7)]), ('06','grip'): dict(open_at=[(768.7,289.3)]),
 ('07','stand'): dict(open_at=[(52.7,286),(135.3,286)]), ('07','talk'): dict(open_at=[(279.3,283.3)]), ('07','back'): dict(open_at=[(479.3,285.3)]),
 ('08','stand'): dict(open_at=[(110,210)]), ('08','back'): dict(open_at=[(477.3,212),(416.7,218.7)]),
 ('10','bidder-4'): dict(open_at=[(483.3,418),(553.8,414.7)]),
 ('11','sweden'): dict(open_at=[(218.7,284)]), ('11','finland'): dict(open_at=[(400.7,250.7),(485.3,268)]),
}
# folder: sheet, metres of the first view, views {file: (view on the sheet, head box, extra)}
PEOPLE = {
 'dealer': dict(sheet='03', metres=1.82, views={
   'stand': ('stand', (68,52,116,120)), 'talk': ('talk', (208,52,258,120)), 'cross': ('cross', (358,54,414,122)),
   'back': ('back', (503,52,550,112)), 'raise': ('raise', (612,57,682,120)), 'reach': ('reach', (784,60,834,126))}),
 'auctioneer': dict(sheet='04', metres=1.74, views={
   'stand': ('stand', (62,90,110,152)), 'talk': ('talk', (210,90,258,154)), 'cross': ('cross', (348,90,398,152)),
   'back': ('back', (494,90,538,150)), 'raise': ('raise', (652,90,698,150)), 'reach': ('reach', (792,94,838,158))}),
 'buyer': dict(sheet='05', metres=1.86, views={
   'stand': ('stand', (62,93,104,152)), 'talk': ('talk', (176,93,220,154)), 'side': ('side', (310,96,354,152)), 'back': ('back', (427,93,468,150)),
   'case': ('case', (542,93,586,152)), 'cross': ('cross', (682,107,724,162)), 'raise': ('raise', (762,114,806,174))}),
 'captain': dict(sheet='06', metres=1.84, views={
   'stand': ('stand', (54,88,112,152)), 'talk': ('talk', (180,88,236,152)), 'cross': ('cross', (298,88,356,152)), 'back': ('back', (420,90,474,146)),
   'raise': ('raise', (546,88,600,152)), 'point': ('point', (658,88,712,152)), 'grip': ('grip', (786,88,842,152))}),
 'valet': dict(sheet='07', metres=1.80, views={
   'stand': ('stand', (68,48,126,128)), 'talk': ('talk', (208,48,264,128)), 'cross': ('cross', (336,50,400,126), dict(mirror=True)), 'back': ('back', (500,50,548,116)),
   'shout': ('palm', (636,56,690,136)), 'breath': ('breath', (734,94,796,174))}),
 'curator': dict(sheet='08', metres=1.80, views={
   'stand': ('stand', (60,76,102,134)), 'talk': ('talk', (176,76,220,134)), 'cross': ('cross', (298,76,348,132)), 'back': ('back', (426,76,470,120)),
   'walk': ('walk', (546,76,588,134)), 'grip': ('grip', (668,76,712,134)), 'surrender': ('surrender', (790,76,832,134))}),
 'guests': dict(sheet='09', metres=1.82, views={
   'man-chatting': ('man-chatting', (570,42,622,110)), 'woman-chatting': ('woman-chatting', (690,50,752,108)),
   'man': ('man', (164,42,210,114)), 'woman': ('woman', (286,48,334,106))}, colours=36),
 'bidders': dict(sheet='10', unit=270, first='bidder-4', views={
   'bidder-1': ('bidder-1', (60,115,128,186)), 'bidder-2': ('bidder-2', (198,102,260,172)), 'bidder-3': ('bidder-3', (354,98,408,182)),
   'bidder-4': ('bidder-4', (496,103,552,166)), 'bidder-5': ('bidder-5', (630,104,690,172)), 'bidder-6': ('bidder-6', (774,107,834,174))}, colours=48, skin=0.35, alone=True),
 'delegations': dict(sheet='11', unit=335/1.85, first='sweden', views={
   'sweden': ('sweden', [(74,104,112,152),(154,119,192,168),(230,107,268,152)]),
   'finland': ('finland', [(344,123,386,174),(432,100,468,152),(518,123,554,168)]),
   'denmark': ('denmark', [(638,109,674,160),(702,117,754,168),(778,107,816,160)])}, colours=48, skin=0.4, alone=True),
}
