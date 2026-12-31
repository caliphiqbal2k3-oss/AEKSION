cd /home/claude/art; mkdir -p out/mask; W="what=safe tz=1.2 lens=80 w=1140 h=840 s2=1.0"
B="$W spp=16 open=1 cash=1 part=mask bx=.30,.20,.72,.82"
for c in aed pkr; do
 for n in 1 2 3 4 5; do [ -s out/mask/$c-A$n.png ] || python3 safe.py out/mask/$c-A$n.png $B cur=$c item=A v=$n; done
 [ -s out/mask/$c-A6.png ] || python3 safe.py out/mask/$c-A6.png $B cur=$c item=A6
 for n in 1 2 3 4 5 6; do [ -s out/mask/$c-B$n.png ] || python3 safe.py out/mask/$c-B$n.png $B cur=$c item=B v=$n; done
 for a in 0 1; do for b in 0 1 2 3 4; do [ $a$b = 00 ] && continue; [ -s out/mask/$c-R$a$b.png ] || python3 safe.py out/mask/$c-R$a$b.png $B cur=$c item=R v=$a,$b; [ -s out/mask/$c-C$a$b.png ] || python3 safe.py out/mask/$c-C$a$b.png $B cur=$c item=C v=$a,$b; done; done
 [ -s out/mask/$c-N.png ] || python3 safe.py out/mask/$c-N.png $B cur=$c item=N
done
for n in 1 2 3 4; do [ -s out/mask/g$n.png ] || python3 safe.py out/mask/g$n.png $B item=g v=$n; done
for n in 1 2 3 4 5 6 7 8 9; do for k in s G S; do [ -s out/mask/$k-$n.png ] || python3 safe.py out/mask/$k-$n.png $B item=$k v=$n; done; done
echo DONE
