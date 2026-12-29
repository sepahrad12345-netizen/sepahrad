#!/bin/bash
# go.sh id : ساخت کامل، بسته‌بندی مدل و مدل دور
cd "$(dirname "$0")"; export BIKE_DIR="${BIKE_DIR:-$PWD}"; id=$1; M=../../assets/models/bikes
python3 mk.py $id && node pack2.mjs $id $M/$id.glb ${2:-88} 2>&1 | tail -1 && python3 lod3.py $id && node simp.mjs $id && node pack2.mjs ${id}_lod $M/$id.lod.glb 2>&1 | tail -1
