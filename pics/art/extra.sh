cd /home/claude/art; W="what=safe tz=1.2 lens=80 w=1140 h=840 s2=1.0"; I="open=1 cash=1 bx=.30,.20,.72,.82"
python3 safe.py out/safe/shelf.png $W spp=90 open=1 cash=1 part=nodoor shelf=1.27
for q in "g5 g 5" "s-10 s 10"; do set -- $q; python3 safe.py out/safe/$1.png $W $I spp=48 part=nodoor item=$2 v=$3; python3 safe.py out/mask/$1.png $W $I spp=16 part=mask item=$2 v=$3; done; echo DONE
