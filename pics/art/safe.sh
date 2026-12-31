cd /home/claude/art; mkdir -p out/safe; W="what=safe tz=1.2 lens=80 w=1140 h=840 s2=1.0"
for i in 0 1 2 3 4 5 6 7; do [ -s out/safe/w$i.png ] || python3 safe.py out/safe/w$i.png $W spp=70 wheel=-$((i*9)); done
[ -s out/safe/box.png ] || python3 safe.py out/safe/box.png $W spp=90 open=1 cash=1 part=nodoor
i=0; for d in 0 4 14 30 49 68 85 98 107 112; do [ -s out/safe/d$i.png ] || python3 safe.py out/safe/d$i.png $W spp=70 open=1 cash=1 part=door deg=$d; i=$((i+1)); done
B="$W spp=48 open=1 cash=1 part=nodoor bx=.30,.20,.72,.82"
[ -s out/safe/i0.png ] || python3 safe.py out/safe/i0.png $B
for c in aed pkr; do
 for n in 1 2 3 4 5; do [ -s out/safe/$c-A$n.png ] || python3 safe.py out/safe/$c-A$n.png $B cur=$c item=A v=$n; done
 [ -s out/safe/$c-A6.png ] || python3 safe.py out/safe/$c-A6.png $B cur=$c item=A6
 for n in 1 2 3 4 5 6; do [ -s out/safe/$c-B$n.png ] || python3 safe.py out/safe/$c-B$n.png $B cur=$c item=B v=$n; done
 for a in 0 1; do for b in 0 1 2 3 4; do [ $a$b = 00 ] && continue; [ -s out/safe/$c-R$a$b.png ] || python3 safe.py out/safe/$c-R$a$b.png $B cur=$c item=R v=$a,$b; [ -s out/safe/$c-C$a$b.png ] || python3 safe.py out/safe/$c-C$a$b.png $B cur=$c item=C v=$a,$b; done; done
 [ -s out/safe/$c-N.png ] || python3 safe.py out/safe/$c-N.png $B cur=$c item=N
done
for n in 1 2 3 4; do [ -s out/safe/g$n.png ] || python3 safe.py out/safe/g$n.png $B item=g v=$n; done
for n in 1 2 3 4 5 6 7 8 9; do for k in s G S; do [ -s out/safe/$k-$n.png ] || python3 safe.py out/safe/$k-$n.png $B item=$k v=$n; done; done
echo DONE
