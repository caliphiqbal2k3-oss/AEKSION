cd /home/claude/art; mkdir -p out/scale; X="w=840 h=728 spp=70 s2=1.2"
while read l r t; do python3 scale2.py out/scale/$l$r.png tilt=$t L=$l R=$r $X; done <<'L'
0 0 0
1 1 0
2 2 0
3 3 0
0 1 6
0 2 10
0 3 13
1 2 7
1 3 10
2 3 7
L
# same size on both sides, the right one a little more
for k in 1 2 3; do python3 scale2.py out/scale/t$k.png tilt=4 L=$k R=$k $X; done
echo DONE
