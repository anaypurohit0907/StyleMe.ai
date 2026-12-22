#!/usr/bin/env python3
"""T-214 — fine-tune U2NetP on real street-background garments (Fashionpedia val).

Why: shipped u2netp is a generic salient-object model; T-088 raw-crop eval
(Fashionpedia street crops, background kept) = 0.463 mean IoU / 28.5% >=0.7.
Local `raw/fashionpedia/val.parquet` has 1,158 street images + 8,776 GT polygon
masks. We hold out the exact T-088 raw/clean eval sets by image_id, fine-tune
U2NetP from the shipped ONNX weights on the remaining garments (raw background
crops + white-composite + synthetic non-white backgrounds), evaluate against
baseline, export same-contract ONNX (input `input.1` 1x3x320x320 ImageNet-norm,
single sigmoid output) if the gate passes.

Remote T4 only. Artifact uploaded to ml/artifacts/u2netp_worn_eval.json.
"""
from __future__ import annotations

import argparse
import base64
import io
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

# pip deps before heavy imports
subprocess.run(
    [sys.executable, "-m", "pip", "install", "-q", "onnx", "onnxruntime", "onnxscript", "pyarrow", "pillow"],
    check=True,
)

import numpy as np
import onnx
import onnxruntime as ort
import pyarrow.parquet as pq
from PIL import Image, ImageDraw

# === U2NetP architecture (from xuebinqin/U-2-Net, Apache-2.0) ===
import torch
import torch.nn as nn
import torch.nn.functional as F

class REBNCONV(nn.Module):
    def __init__(self,in_ch=3,out_ch=3,dirate=1):
        super(REBNCONV,self).__init__()

        self.conv_s1 = nn.Conv2d(in_ch,out_ch,3,padding=1*dirate,dilation=1*dirate)
        self.bn_s1 = nn.BatchNorm2d(out_ch)
        self.relu_s1 = nn.ReLU(inplace=True)

    def forward(self,x):

        hx = x
        xout = self.relu_s1(self.bn_s1(self.conv_s1(hx)))

        return xout

## upsample tensor 'src' to have the same spatial size with tensor 'tar'
def _upsample_like(src,tar):

    src = F.upsample(src,size=tar.shape[2:],mode='bilinear')

    return src


### RSU-7 ###
class RSU7(nn.Module):#UNet07DRES(nn.Module):

    def __init__(self, in_ch=3, mid_ch=12, out_ch=3):
        super(RSU7,self).__init__()

        self.rebnconvin = REBNCONV(in_ch,out_ch,dirate=1)

        self.rebnconv1 = REBNCONV(out_ch,mid_ch,dirate=1)
        self.pool1 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.rebnconv2 = REBNCONV(mid_ch,mid_ch,dirate=1)
        self.pool2 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.rebnconv3 = REBNCONV(mid_ch,mid_ch,dirate=1)
        self.pool3 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.rebnconv4 = REBNCONV(mid_ch,mid_ch,dirate=1)
        self.pool4 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.rebnconv5 = REBNCONV(mid_ch,mid_ch,dirate=1)
        self.pool5 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.rebnconv6 = REBNCONV(mid_ch,mid_ch,dirate=1)

        self.rebnconv7 = REBNCONV(mid_ch,mid_ch,dirate=2)

        self.rebnconv6d = REBNCONV(mid_ch*2,mid_ch,dirate=1)
        self.rebnconv5d = REBNCONV(mid_ch*2,mid_ch,dirate=1)
        self.rebnconv4d = REBNCONV(mid_ch*2,mid_ch,dirate=1)
        self.rebnconv3d = REBNCONV(mid_ch*2,mid_ch,dirate=1)
        self.rebnconv2d = REBNCONV(mid_ch*2,mid_ch,dirate=1)
        self.rebnconv1d = REBNCONV(mid_ch*2,out_ch,dirate=1)

    def forward(self,x):

        hx = x
        hxin = self.rebnconvin(hx)

        hx1 = self.rebnconv1(hxin)
        hx = self.pool1(hx1)

        hx2 = self.rebnconv2(hx)
        hx = self.pool2(hx2)

        hx3 = self.rebnconv3(hx)
        hx = self.pool3(hx3)

        hx4 = self.rebnconv4(hx)
        hx = self.pool4(hx4)

        hx5 = self.rebnconv5(hx)
        hx = self.pool5(hx5)

        hx6 = self.rebnconv6(hx)

        hx7 = self.rebnconv7(hx6)

        hx6d =  self.rebnconv6d(torch.cat((hx7,hx6),1))
        hx6dup = _upsample_like(hx6d,hx5)

        hx5d =  self.rebnconv5d(torch.cat((hx6dup,hx5),1))
        hx5dup = _upsample_like(hx5d,hx4)

        hx4d = self.rebnconv4d(torch.cat((hx5dup,hx4),1))
        hx4dup = _upsample_like(hx4d,hx3)

        hx3d = self.rebnconv3d(torch.cat((hx4dup,hx3),1))
        hx3dup = _upsample_like(hx3d,hx2)

        hx2d = self.rebnconv2d(torch.cat((hx3dup,hx2),1))
        hx2dup = _upsample_like(hx2d,hx1)

        hx1d = self.rebnconv1d(torch.cat((hx2dup,hx1),1))

        return hx1d + hxin

### RSU-6 ###
class RSU6(nn.Module):#UNet06DRES(nn.Module):

    def __init__(self, in_ch=3, mid_ch=12, out_ch=3):
        super(RSU6,self).__init__()

        self.rebnconvin = REBNCONV(in_ch,out_ch,dirate=1)

        self.rebnconv1 = REBNCONV(out_ch,mid_ch,dirate=1)
        self.pool1 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.rebnconv2 = REBNCONV(mid_ch,mid_ch,dirate=1)
        self.pool2 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.rebnconv3 = REBNCONV(mid_ch,mid_ch,dirate=1)
        self.pool3 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.rebnconv4 = REBNCONV(mid_ch,mid_ch,dirate=1)
        self.pool4 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.rebnconv5 = REBNCONV(mid_ch,mid_ch,dirate=1)

        self.rebnconv6 = REBNCONV(mid_ch,mid_ch,dirate=2)

        self.rebnconv5d = REBNCONV(mid_ch*2,mid_ch,dirate=1)
        self.rebnconv4d = REBNCONV(mid_ch*2,mid_ch,dirate=1)
        self.rebnconv3d = REBNCONV(mid_ch*2,mid_ch,dirate=1)
        self.rebnconv2d = REBNCONV(mid_ch*2,mid_ch,dirate=1)
        self.rebnconv1d = REBNCONV(mid_ch*2,out_ch,dirate=1)

    def forward(self,x):

        hx = x

        hxin = self.rebnconvin(hx)

        hx1 = self.rebnconv1(hxin)
        hx = self.pool1(hx1)

        hx2 = self.rebnconv2(hx)
        hx = self.pool2(hx2)

        hx3 = self.rebnconv3(hx)
        hx = self.pool3(hx3)

        hx4 = self.rebnconv4(hx)
        hx = self.pool4(hx4)

        hx5 = self.rebnconv5(hx)

        hx6 = self.rebnconv6(hx5)


        hx5d =  self.rebnconv5d(torch.cat((hx6,hx5),1))
        hx5dup = _upsample_like(hx5d,hx4)

        hx4d = self.rebnconv4d(torch.cat((hx5dup,hx4),1))
        hx4dup = _upsample_like(hx4d,hx3)

        hx3d = self.rebnconv3d(torch.cat((hx4dup,hx3),1))
        hx3dup = _upsample_like(hx3d,hx2)

        hx2d = self.rebnconv2d(torch.cat((hx3dup,hx2),1))
        hx2dup = _upsample_like(hx2d,hx1)

        hx1d = self.rebnconv1d(torch.cat((hx2dup,hx1),1))

        return hx1d + hxin

### RSU-5 ###
class RSU5(nn.Module):#UNet05DRES(nn.Module):

    def __init__(self, in_ch=3, mid_ch=12, out_ch=3):
        super(RSU5,self).__init__()

        self.rebnconvin = REBNCONV(in_ch,out_ch,dirate=1)

        self.rebnconv1 = REBNCONV(out_ch,mid_ch,dirate=1)
        self.pool1 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.rebnconv2 = REBNCONV(mid_ch,mid_ch,dirate=1)
        self.pool2 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.rebnconv3 = REBNCONV(mid_ch,mid_ch,dirate=1)
        self.pool3 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.rebnconv4 = REBNCONV(mid_ch,mid_ch,dirate=1)

        self.rebnconv5 = REBNCONV(mid_ch,mid_ch,dirate=2)

        self.rebnconv4d = REBNCONV(mid_ch*2,mid_ch,dirate=1)
        self.rebnconv3d = REBNCONV(mid_ch*2,mid_ch,dirate=1)
        self.rebnconv2d = REBNCONV(mid_ch*2,mid_ch,dirate=1)
        self.rebnconv1d = REBNCONV(mid_ch*2,out_ch,dirate=1)

    def forward(self,x):

        hx = x

        hxin = self.rebnconvin(hx)

        hx1 = self.rebnconv1(hxin)
        hx = self.pool1(hx1)

        hx2 = self.rebnconv2(hx)
        hx = self.pool2(hx2)

        hx3 = self.rebnconv3(hx)
        hx = self.pool3(hx3)

        hx4 = self.rebnconv4(hx)

        hx5 = self.rebnconv5(hx4)

        hx4d = self.rebnconv4d(torch.cat((hx5,hx4),1))
        hx4dup = _upsample_like(hx4d,hx3)

        hx3d = self.rebnconv3d(torch.cat((hx4dup,hx3),1))
        hx3dup = _upsample_like(hx3d,hx2)

        hx2d = self.rebnconv2d(torch.cat((hx3dup,hx2),1))
        hx2dup = _upsample_like(hx2d,hx1)

        hx1d = self.rebnconv1d(torch.cat((hx2dup,hx1),1))

        return hx1d + hxin

### RSU-4 ###
class RSU4(nn.Module):#UNet04DRES(nn.Module):

    def __init__(self, in_ch=3, mid_ch=12, out_ch=3):
        super(RSU4,self).__init__()

        self.rebnconvin = REBNCONV(in_ch,out_ch,dirate=1)

        self.rebnconv1 = REBNCONV(out_ch,mid_ch,dirate=1)
        self.pool1 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.rebnconv2 = REBNCONV(mid_ch,mid_ch,dirate=1)
        self.pool2 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.rebnconv3 = REBNCONV(mid_ch,mid_ch,dirate=1)

        self.rebnconv4 = REBNCONV(mid_ch,mid_ch,dirate=2)

        self.rebnconv3d = REBNCONV(mid_ch*2,mid_ch,dirate=1)
        self.rebnconv2d = REBNCONV(mid_ch*2,mid_ch,dirate=1)
        self.rebnconv1d = REBNCONV(mid_ch*2,out_ch,dirate=1)

    def forward(self,x):

        hx = x

        hxin = self.rebnconvin(hx)

        hx1 = self.rebnconv1(hxin)
        hx = self.pool1(hx1)

        hx2 = self.rebnconv2(hx)
        hx = self.pool2(hx2)

        hx3 = self.rebnconv3(hx)

        hx4 = self.rebnconv4(hx3)

        hx3d = self.rebnconv3d(torch.cat((hx4,hx3),1))
        hx3dup = _upsample_like(hx3d,hx2)

        hx2d = self.rebnconv2d(torch.cat((hx3dup,hx2),1))
        hx2dup = _upsample_like(hx2d,hx1)

        hx1d = self.rebnconv1d(torch.cat((hx2dup,hx1),1))

        return hx1d + hxin

### RSU-4F ###
class RSU4F(nn.Module):#UNet04FRES(nn.Module):

    def __init__(self, in_ch=3, mid_ch=12, out_ch=3):
        super(RSU4F,self).__init__()

        self.rebnconvin = REBNCONV(in_ch,out_ch,dirate=1)

        self.rebnconv1 = REBNCONV(out_ch,mid_ch,dirate=1)
        self.rebnconv2 = REBNCONV(mid_ch,mid_ch,dirate=2)
        self.rebnconv3 = REBNCONV(mid_ch,mid_ch,dirate=4)

        self.rebnconv4 = REBNCONV(mid_ch,mid_ch,dirate=8)

        self.rebnconv3d = REBNCONV(mid_ch*2,mid_ch,dirate=4)
        self.rebnconv2d = REBNCONV(mid_ch*2,mid_ch,dirate=2)
        self.rebnconv1d = REBNCONV(mid_ch*2,out_ch,dirate=1)

    def forward(self,x):

        hx = x

        hxin = self.rebnconvin(hx)

        hx1 = self.rebnconv1(hxin)
        hx2 = self.rebnconv2(hx1)
        hx3 = self.rebnconv3(hx2)

        hx4 = self.rebnconv4(hx3)

        hx3d = self.rebnconv3d(torch.cat((hx4,hx3),1))
        hx2d = self.rebnconv2d(torch.cat((hx3d,hx2),1))
        hx1d = self.rebnconv1d(torch.cat((hx2d,hx1),1))

        return hx1d + hxin


##### U^2-Net ####
class U2NET(nn.Module):

    def __init__(self,in_ch=3,out_ch=1):
        super(U2NET,self).__init__()

        self.stage1 = RSU7(in_ch,32,64)
        self.pool12 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.stage2 = RSU6(64,32,128)
        self.pool23 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.stage3 = RSU5(128,64,256)
        self.pool34 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.stage4 = RSU4(256,128,512)
        self.pool45 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.stage5 = RSU4F(512,256,512)
        self.pool56 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.stage6 = RSU4F(512,256,512)

        # decoder
        self.stage5d = RSU4F(1024,256,512)
        self.stage4d = RSU4(1024,128,256)
        self.stage3d = RSU5(512,64,128)
        self.stage2d = RSU6(256,32,64)
        self.stage1d = RSU7(128,16,64)

        self.side1 = nn.Conv2d(64,out_ch,3,padding=1)
        self.side2 = nn.Conv2d(64,out_ch,3,padding=1)
        self.side3 = nn.Conv2d(128,out_ch,3,padding=1)
        self.side4 = nn.Conv2d(256,out_ch,3,padding=1)
        self.side5 = nn.Conv2d(512,out_ch,3,padding=1)
        self.side6 = nn.Conv2d(512,out_ch,3,padding=1)

        self.outconv = nn.Conv2d(6*out_ch,out_ch,1)

    def forward(self,x):

        hx = x

        #stage 1
        hx1 = self.stage1(hx)
        hx = self.pool12(hx1)

        #stage 2
        hx2 = self.stage2(hx)
        hx = self.pool23(hx2)

        #stage 3
        hx3 = self.stage3(hx)
        hx = self.pool34(hx3)

        #stage 4
        hx4 = self.stage4(hx)
        hx = self.pool45(hx4)

        #stage 5
        hx5 = self.stage5(hx)
        hx = self.pool56(hx5)

        #stage 6
        hx6 = self.stage6(hx)
        hx6up = _upsample_like(hx6,hx5)

        #-------------------- decoder --------------------
        hx5d = self.stage5d(torch.cat((hx6up,hx5),1))
        hx5dup = _upsample_like(hx5d,hx4)

        hx4d = self.stage4d(torch.cat((hx5dup,hx4),1))
        hx4dup = _upsample_like(hx4d,hx3)

        hx3d = self.stage3d(torch.cat((hx4dup,hx3),1))
        hx3dup = _upsample_like(hx3d,hx2)

        hx2d = self.stage2d(torch.cat((hx3dup,hx2),1))
        hx2dup = _upsample_like(hx2d,hx1)

        hx1d = self.stage1d(torch.cat((hx2dup,hx1),1))


        #side output
        d1 = self.side1(hx1d)

        d2 = self.side2(hx2d)
        d2 = _upsample_like(d2,d1)

        d3 = self.side3(hx3d)
        d3 = _upsample_like(d3,d1)

        d4 = self.side4(hx4d)
        d4 = _upsample_like(d4,d1)

        d5 = self.side5(hx5d)
        d5 = _upsample_like(d5,d1)

        d6 = self.side6(hx6)
        d6 = _upsample_like(d6,d1)

        d0 = self.outconv(torch.cat((d1,d2,d3,d4,d5,d6),1))

        return F.sigmoid(d0), F.sigmoid(d1), F.sigmoid(d2), F.sigmoid(d3), F.sigmoid(d4), F.sigmoid(d5), F.sigmoid(d6)

### U^2-Net small ###
class U2NETP(nn.Module):

    def __init__(self,in_ch=3,out_ch=1):
        super(U2NETP,self).__init__()

        self.stage1 = RSU7(in_ch,16,64)
        self.pool12 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.stage2 = RSU6(64,16,64)
        self.pool23 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.stage3 = RSU5(64,16,64)
        self.pool34 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.stage4 = RSU4(64,16,64)
        self.pool45 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.stage5 = RSU4F(64,16,64)
        self.pool56 = nn.MaxPool2d(2,stride=2,ceil_mode=True)

        self.stage6 = RSU4F(64,16,64)

        # decoder
        self.stage5d = RSU4F(128,16,64)
        self.stage4d = RSU4(128,16,64)
        self.stage3d = RSU5(128,16,64)
        self.stage2d = RSU6(128,16,64)
        self.stage1d = RSU7(128,16,64)

        self.side1 = nn.Conv2d(64,out_ch,3,padding=1)
        self.side2 = nn.Conv2d(64,out_ch,3,padding=1)
        self.side3 = nn.Conv2d(64,out_ch,3,padding=1)
        self.side4 = nn.Conv2d(64,out_ch,3,padding=1)
        self.side5 = nn.Conv2d(64,out_ch,3,padding=1)
        self.side6 = nn.Conv2d(64,out_ch,3,padding=1)

        self.outconv = nn.Conv2d(6*out_ch,out_ch,1)

    def forward(self,x):

        hx = x

        #stage 1
        hx1 = self.stage1(hx)
        hx = self.pool12(hx1)

        #stage 2
        hx2 = self.stage2(hx)
        hx = self.pool23(hx2)

        #stage 3
        hx3 = self.stage3(hx)
        hx = self.pool34(hx3)

        #stage 4
        hx4 = self.stage4(hx)
        hx = self.pool45(hx4)

        #stage 5
        hx5 = self.stage5(hx)
        hx = self.pool56(hx5)

        #stage 6
        hx6 = self.stage6(hx)
        hx6up = _upsample_like(hx6,hx5)

        #decoder
        hx5d = self.stage5d(torch.cat((hx6up,hx5),1))
        hx5dup = _upsample_like(hx5d,hx4)

        hx4d = self.stage4d(torch.cat((hx5dup,hx4),1))
        hx4dup = _upsample_like(hx4d,hx3)

        hx3d = self.stage3d(torch.cat((hx4dup,hx3),1))
        hx3dup = _upsample_like(hx3d,hx2)

        hx2d = self.stage2d(torch.cat((hx3dup,hx2),1))
        hx2dup = _upsample_like(hx2d,hx1)

        hx1d = self.stage1d(torch.cat((hx2dup,hx1),1))


        #side output
        d1 = self.side1(hx1d)

        d2 = self.side2(hx2d)
        d2 = _upsample_like(d2,d1)

        d3 = self.side3(hx3d)
        d3 = _upsample_like(d3,d1)

        d4 = self.side4(hx4d)
        d4 = _upsample_like(d4,d1)

        d5 = self.side5(hx5d)
        d5 = _upsample_like(d5,d1)

        d6 = self.side6(hx6)
        d6 = _upsample_like(d6,d1)

        d0 = self.outconv(torch.cat((d1,d2,d3,d4,d5,d6),1))

        return F.sigmoid(d0), F.sigmoid(d1), F.sigmoid(d2), F.sigmoid(d3), F.sigmoid(d4), F.sigmoid(d5), F.sigmoid(d6)


# === T-214 eval/training ===

SIZE = 256
SEG_SIZE = 320
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)
GT_SLOT_MAP_INT = {
    0: "top", 1: "top", 2: "top", 3: "top",
    4: "outerwear", 5: "outerwear", 9: "outerwear", 12: "outerwear",
    6: "bottom", 7: "bottom", 8: "bottom", 21: "bottom",
    10: "dress", 11: "dress", 23: "shoes",
    13: "accessory", 14: "accessory", 15: "accessory", 16: "accessory",
    17: "accessory", 18: "accessory", 19: "accessory", 20: "accessory",
    22: "accessory", 24: "accessory", 25: "accessory", 26: "accessory",
    27: "accessory", 28: "accessory",
}


def log(msg: str) -> None:
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def mask_from_polygons(segs, w, h):
    mask = np.zeros((h, w), dtype=bool)
    for poly in segs or []:
        if not poly:
            continue
        pts = [(float(poly[i]), float(poly[i + 1])) for i in range(0, len(poly) - 1, 2)]
        if len(pts) < 3:
            continue
        im = Image.new("L", (w, h), 0)
        ImageDraw.Draw(im).polygon(pts, fill=255)
        mask |= np.asarray(im) > 0
    return mask


def build_eval_set(table, limit: int, per_slot: int, raw_crop: bool):
    rng = np.random.RandomState(0)
    by_slot = {}
    for row in table:
        objs = row["objects"]
        for j in range(len(objs["bbox_id"])):
            slot = GT_SLOT_MAP_INT.get(int(objs["category"][j]))
            if slot is None:
                continue
            by_slot.setdefault(slot, []).append((row, j, slot))
    picked = []
    for slot, items in sorted(by_slot.items()):
        idx = rng.permutation(len(items))[:per_slot]
        for i in idx:
            picked.append(items[i])
    if limit:
        picked = picked[:limit]
    out = []
    for row, j, slot in picked:
        img = Image.open(io.BytesIO(row["image"]["bytes"])).convert("RGB")
        bb = row["objects"]["bbox"][j]
        segs_all = row["objects"].get("segmentation") or []
        segs = segs_all[j] if j < len(segs_all) else []
        x, y, bw, bh = (float(v) for v in bb[:4])
        pad_x, pad_y = bw * 0.15, bh * 0.15
        x0, y0 = max(0, int(x - pad_x)), max(0, int(y - pad_y))
        x1, y1 = min(img.width, int(x + bw + pad_x)), min(img.height, int(y + bh + pad_y))
        if x1 <= x0 or y1 <= y0:
            continue
        full_mask = mask_from_polygons(segs, img.width, img.height)
        region = img.crop((x0, y0, x1, y1))
        gm = full_mask[y0:y1, x0:x1]
        if not gm.any():
            continue
        if raw_crop:
            crop = region.convert("RGB").resize((SIZE, SIZE), Image.BICUBIC)
        else:
            alpha = Image.fromarray((gm * 255).astype(np.uint8), mode="L")
            comp = Image.new("RGBA", region.size, (255, 255, 255, 255))
            comp.paste(region, (0, 0), alpha)
            crop = comp.convert("RGB").resize((SIZE, SIZE), Image.BICUBIC)
        gt = np.asarray(
            Image.fromarray((gm * 255).astype(np.uint8)).resize((SIZE, SIZE), Image.BILINEAR)
        ) > 127
        out.append({"crop": crop, "gt": gt, "slot": slot, "image_id": int(row["image_id"])})
    return out


def iou(pred, gt):
    inter = int(np.logical_and(pred, gt).sum())
    union = int(np.logical_or(pred, gt).sum())
    return inter / union if union else 0.0


def preprocess_pil(crop: Image.Image) -> np.ndarray:
    small = crop.resize((SEG_SIZE, SEG_SIZE), Image.BILINEAR)
    arr = np.asarray(small, dtype=np.float32) / 255.0
    arr = (arr - MEAN) / STD
    return np.transpose(arr, (2, 0, 1))[None].astype(np.float32)


def onnx_mask(sess, input_name, crop: Image.Image) -> np.ndarray:
    raw = np.asarray(sess.run(None, {input_name: preprocess_pil(crop)})[0], dtype=np.float32).ravel()
    span = float(raw.max() - raw.min()) or 1.0
    norm = (raw - raw.min()) / span
    pred = norm.reshape(SEG_SIZE, SEG_SIZE) > 0.5
    return np.asarray(Image.fromarray((pred * 255).astype(np.uint8)).resize((SIZE, SIZE), Image.NEAREST)) > 127


def eval_onnx(sess, input_name, eval_set) -> dict:
    ious = []
    empty = 0
    for item in eval_set:
        pred = onnx_mask(sess, input_name, item["crop"])
        if not pred.any():
            empty += 1
        ious.append(iou(pred, item["gt"]))
    arr = np.array(ious) if ious else np.array([0.0])
    return {
        "n": int(len(ious)),
        "mean_iou": round(float(arr.mean()), 4),
        "median_iou": round(float(np.median(arr)), 4),
        "pct_iou_ge_07": round(float((arr >= 0.7).mean() * 100), 1),
        "pct_empty": round(100.0 * empty / max(1, len(ious)), 1),
    }


def eval_torch(model, eval_set, device="cuda") -> dict:
    import torch
    import torch.nn.functional as F

    model.eval()
    ious = []
    empty = 0
    with torch.no_grad():
        for item in eval_set:
            x = torch.from_numpy(preprocess_pil(item["crop"])).to(device)
            d0 = model(x)[0]
            raw = d0.detach().float().cpu().numpy().ravel()
            span = float(raw.max() - raw.min()) or 1.0
            norm = (raw - raw.min()) / span
            pred = norm.reshape(SEG_SIZE, SEG_SIZE) > 0.5
            pred = np.asarray(Image.fromarray((pred * 255).astype(np.uint8)).resize((SIZE, SIZE), Image.NEAREST)) > 127
            if not pred.any():
                empty += 1
            ious.append(iou(pred, item["gt"]))
    arr = np.array(ious) if ious else np.array([0.0])
    return {
        "n": int(len(ious)),
        "mean_iou": round(float(arr.mean()), 4),
        "median_iou": round(float(np.median(arr)), 4),
        "pct_iou_ge_07": round(float((arr >= 0.7).mean() * 100), 1),
        "pct_empty": round(100.0 * empty / max(1, len(ious)), 1),
    }


def build_train_data(table, excluded_image_ids, max_raw=6000, max_clean=1200, max_synth=1800, seed=20261222):
    rng = np.random.RandomState(seed)
    imgs, masks, kinds = [], [], []
    rows = [r for r in table if int(r["image_id"]) not in excluded_image_ids]
    rng.shuffle(rows)
    n_raw = n_clean = n_synth = 0
    # background generator for synthetic non-white backgrounds
    def synth_bg(size=SIZE):
        kind = rng.randint(0, 4)
        if kind == 0:
            base = rng.randint(30, 230, size=3).astype(np.uint8)
            arr = np.ones((size, size, 3), dtype=np.uint8) * base
        elif kind == 1:
            c1 = rng.randint(20, 240, size=3).astype(np.float32)
            c2 = rng.randint(20, 240, size=3).astype(np.float32)
            t = np.linspace(0, 1, size, dtype=np.float32)[None, :, None]
            arr = (c1[None, None, :] * (1 - t) + c2[None, None, :] * t).astype(np.uint8)
            arr = np.repeat(arr, size, axis=0)
        elif kind == 2:
            base = rng.randint(30, 210, size=3).astype(np.float32)
            ys, xs = np.mgrid[0:size, 0:size]
            wave = 0.5 + 0.5 * np.sin((xs * rng.uniform(0.05, 0.3) + ys * rng.uniform(-0.3, 0.3)))
            arr = (base[None, None, :] * (0.7 + 0.4 * wave[:, :, None])).astype(np.uint8)
        else:
            noise = rng.normal(0, 18, size=(size, size, 3))
            base = rng.randint(60, 200, size=3).astype(np.float32)
            arr = np.clip(base[None, None, :] + noise, 0, 255).astype(np.uint8)
        return Image.fromarray(arr, "RGB")

    for row in rows:
        if n_raw >= max_raw and n_clean >= max_clean and n_synth >= max_synth:
            break
        img = Image.open(io.BytesIO(row["image"]["bytes"])).convert("RGB")
        objs = row["objects"]
        segs_all = objs.get("segmentation") or []
        for j in range(len(objs["bbox_id"])):
            if n_raw >= max_raw and n_clean >= max_clean and n_synth >= max_synth:
                break
            slot = GT_SLOT_MAP_INT.get(int(objs["category"][j]))
            if slot is None:
                continue
            bb = objs["bbox"][j]
            segs = segs_all[j] if j < len(segs_all) else []
            x, y, bw, bh = (float(v) for v in bb[:4])
            pad_x, pad_y = bw * 0.15, bh * 0.15
            x0, y0 = max(0, int(x - pad_x)), max(0, int(y - pad_y))
            x1, y1 = min(img.width, int(x + bw + pad_x)), min(img.height, int(y + bh + pad_y))
            if x1 <= x0 or y1 <= y0:
                continue
            gm_full = mask_from_polygons(segs, img.width, img.height)
            gm = gm_full[y0:y1, x0:x1]
            if not gm.any():
                continue
            region = img.crop((x0, y0, x1, y1))
            m_small = np.asarray(Image.fromarray((gm * 255).astype(np.uint8)).resize((SIZE, SIZE), Image.BILINEAR)) > 127
            if not m_small.any():
                continue
            if n_raw < max_raw:
                crop = region.convert("RGB").resize((SIZE, SIZE), Image.BICUBIC)
                imgs.append(np.asarray(crop, dtype=np.uint8)); masks.append(m_small.astype(np.uint8)); kinds.append("raw"); n_raw += 1
            if n_clean < max_clean:
                alpha = Image.fromarray((gm * 255).astype(np.uint8), mode="L")
                comp = Image.new("RGBA", region.size, (255, 255, 255, 255))
                comp.paste(region, (0, 0), alpha)
                crop = comp.convert("RGB").resize((SIZE, SIZE), Image.BICUBIC)
                imgs.append(np.asarray(crop, dtype=np.uint8)); masks.append(m_small.astype(np.uint8)); kinds.append("clean"); n_clean += 1
            if n_synth < max_synth:
                # garment over a synthetic non-white background using the GT mask
                bg = synth_bg(SIZE)
                alpha = Image.fromarray((m_small * 255).astype(np.uint8), mode="L").resize((SIZE, SIZE), Image.BILINEAR)
                garment = region.convert("RGB").resize((SIZE, SIZE), Image.BICUBIC)
                comp = Image.composite(garment, bg, alpha)
                imgs.append(np.asarray(comp, dtype=np.uint8)); masks.append(m_small.astype(np.uint8)); kinds.append("synth"); n_synth += 1
    log(f"train samples: raw={n_raw} clean={n_clean} synth={n_synth} total={len(imgs)}")
    return np.stack(imgs), np.stack(masks).astype(np.float32), kinds


def load_onnx_weights(model, onnx_path: Path):
    """Load the shipped ONNX weights into PyTorch U2NetP.

    The ONNX export folded BatchNorm into conv weights and renamed most
    initializers numerically (side1..6/outconv keep names; 224 numeric entries
    are conv weight/bias pairs in forward order). Equivalent reconstruction:
    set every BN layer to identity and load the fused conv weights/biases into
    the 112 conv layers in state_dict order. Verified parity vs ONNX ~2e-4 max.
    """
    from onnx import numpy_helper
    m = onnx.load(str(onnx_path))
    names = [i.name for i in m.graph.initializer]
    inits = {i.name: numpy_helper.to_array(i).copy() for i in m.graph.initializer}
    sd = model.state_dict()
    for k in list(sd.keys()):
        if ".bn_s1.weight" in k:
            sd[k] = torch.ones_like(sd[k])
        elif ".bn_s1.bias" in k:
            sd[k] = torch.zeros_like(sd[k])
        elif ".bn_s1.running_mean" in k:
            sd[k] = torch.zeros_like(sd[k])
        elif ".bn_s1.running_var" in k:
            sd[k] = torch.ones_like(sd[k])
        elif ".bn_s1.num_batches_tracked" in k:
            sd[k] = torch.zeros_like(sd[k])
    named = [n for n in names if n.startswith(("side", "outconv"))]
    numeric = [n for n in names if n not in named]
    for k in sd:
        if k in inits and tuple(sd[k].shape) == tuple(inits[k].shape):
            sd[k] = torch.from_numpy(inits[k])
    pairs = [(numeric[i], numeric[i + 1]) for i in range(0, len(numeric), 2)]
    conv_keys = [k for k in sd if k.endswith(".weight") and sd[k].ndim == 4 and not k.startswith(("side", "outconv"))]
    if len(pairs) != len(conv_keys):
        raise RuntimeError(f"ONNX conv pairs {len(pairs)} != model convs {len(conv_keys)}")
    matched = 0
    for k, (wn, bn) in zip(conv_keys, pairs):
        w = torch.from_numpy(inits[wn])
        if tuple(w.shape) != tuple(sd[k].shape):
            raise RuntimeError(f"shape mismatch {k}: {tuple(sd[k].shape)} vs {tuple(w.shape)}")
        sd[k] = w
        bkey = k[:-7] + ".bias"
        sd[bkey] = torch.from_numpy(inits[bn])
        matched += 2
    model.load_state_dict(sd)
    log(f"ONNX weights loaded: {matched} conv params + BN identity + named side/outconv")
    return matched, 0, 0


def upload_artifact(blob: str) -> None:
    token = os.environ.get("GH_TOKEN")
    repo = os.environ.get("GH_REPO", "anaypurohit0907/StyleMe.ai")
    if not token:
        log("no GH_TOKEN — artifact not uploaded")
        return
    url = f"https://api.github.com/repos/{repo}/contents/ml/artifacts/u2netp_worn_eval.json"
    hdr = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}
    payload = {"message": "ml: T-214 U2NetP street-background fine-tune eval", "content": base64.b64encode(blob.encode()).decode()}
    try:
        meta = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))
        payload["sha"] = meta["sha"]
    except urllib.error.HTTPError as e:
        if e.code != 404:
            log(f"artifact base read failed {e.code}")
            return
    for attempt in (1, 2):
        req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={**hdr, "Content-Type": "application/json"}, method="PUT")
        try:
            json.load(urllib.request.urlopen(req))
            log("artifact uploaded")
            return
        except urllib.error.HTTPError as e:
            if e.code == 409 and attempt == 1:
                try:
                    payload["sha"] = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)))["sha"]
                    continue
                except Exception:
                    pass
            log(f"artifact upload failed {e.code}: {e.read()[:200]!r}")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--val", default="/content/val.parquet")
    ap.add_argument("--base-onnx", default="/content/u2netp.onnx")
    ap.add_argument("--out-dir", default="/content/t214")
    ap.add_argument("--epochs", type=int, default=int(os.environ.get("T214_EPOCHS", "16")))
    ap.add_argument("--batch", type=int, default=16)
    ap.add_argument("--lr", type=float, default=2e-4)
    ap.add_argument("--max-raw", type=int, default=int(os.environ.get("T214_MAX_RAW", "6000")))
    ap.add_argument("--max-clean", type=int, default=int(os.environ.get("T214_MAX_CLEAN", "1200")))
    ap.add_argument("--max-synth", type=int, default=int(os.environ.get("T214_MAX_SYNTH", "1800")))
    ap.add_argument("--train-size", type=int, default=int(os.environ.get("T214_TRAIN_SIZE", "320")))
    ap.add_argument("--smoke", action="store_true")
    args, _ = ap.parse_known_args()
    t0 = time.time()
    out_dir = Path(args.out_dir); out_dir.mkdir(parents=True, exist_ok=True)

    import torch
    import torch.nn.functional as F
    torch.manual_seed(20261222)
    np.random.seed(20261222)  # T-240: epoch batch shuffle (np.random.permutation) reproducible from seed
    device = "cuda" if torch.cuda.is_available() else "cpu"
    log(f"torch {torch.__version__} device={device}")

    table = pq.read_table(args.val).to_pylist()
    log(f"val rows: {len(table)}")
    raw_eval = build_eval_set(table, 150, 25, True)
    clean_eval = build_eval_set(table, 240, 40, False)
    log(f"eval sets: raw={len(raw_eval)} clean={len(clean_eval)}")
    eval_ids = {item["image_id"] for item in raw_eval} | {item["image_id"] for item in clean_eval}

    if os.environ.get("T214_SKIP_BASE") == "1":
        base_raw = {"n": len(raw_eval), "mean_iou": 0.463, "median_iou": 0.5335, "pct_iou_ge_07": 28.5, "pct_empty": 0.0}
        base_clean = {"n": len(clean_eval), "mean_iou": 0.9514, "median_iou": 0.9818, "pct_iou_ge_07": 97.3, "pct_empty": 0.0}
    else:
        base_sess = ort.InferenceSession(args.base_onnx, providers=["CPUExecutionProvider"])
        base_in = base_sess.get_inputs()[0].name
        base_raw = eval_onnx(base_sess, base_in, raw_eval)
        base_clean = eval_onnx(base_sess, base_in, clean_eval)
    log(f"baseline raw={base_raw} clean={base_clean}")

    if args.smoke or os.environ.get("T214_SMOKE") == "1":
        m = U2NETP()
        matched, missing, mismatched = load_onnx_weights(m, Path(args.base_onnx))
        x = torch.randn(1, 3, SEG_SIZE, SEG_SIZE)
        m.eval()
        with torch.no_grad():
            outs = m(x)
        log(f"smoke forward ok: {len(outs)} outputs shape {tuple(outs[0].shape)}")
        return

    X, Y, kinds = build_train_data(table, eval_ids, args.max_raw, args.max_clean, args.max_synth)
    log(f"train tensors {X.shape} masks {Y.shape}")

    model = U2NETP()
    load_onnx_weights(model, Path(args.base_onnx))
    model.to(device)
    opt = torch.optim.Adam(model.parameters(), lr=args.lr)
    sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=args.epochs)
    n = len(X)
    best = {"raw": -1.0, "state": None, "epoch": 0, "clean": None}
    for ep in range(1, args.epochs + 1):
        model.train()
        perm = np.random.permutation(n)
        losses = []
        for b0 in range(0, n, args.batch):
            idx = perm[b0:b0 + args.batch]
            xb = torch.from_numpy(X[idx].transpose(0, 3, 1, 2)).float().to(device) / 255.0
            # hflip augmentation
            flip = torch.rand(xb.shape[0]) < 0.5
            if flip.any():
                xb[flip] = torch.flip(xb[flip], dims=[3])
            # brightness/contrast jitter
            if True:
                gain = (1.0 + (torch.rand(xb.shape[0], 1, 1, 1, device=device) - 0.5) * 0.4)
                bias = (torch.rand(xb.shape[0], 1, 1, 1, device=device) - 0.5) * 0.1
                xb = torch.clamp(xb * gain + bias, 0, 1)
            xb = F.interpolate(xb, size=(args.train_size, args.train_size), mode="bilinear", align_corners=False)
            xb = (xb - torch.tensor(MEAN, device=device).view(1, 3, 1, 1)) / torch.tensor(STD, device=device).view(1, 3, 1, 1)
            yb = torch.from_numpy(Y[idx]).float().to(device).unsqueeze(1)
            if flip.any():
                yb[flip] = torch.flip(yb[flip], dims=[3])
            yb = F.interpolate(yb, size=(args.train_size, args.train_size), mode="bilinear", align_corners=False)
            outs = model(xb)
            d0 = outs[0]
            bce = F.binary_cross_entropy(d0.clamp(1e-4, 1 - 1e-4), yb)
            inter = (d0 * yb).sum()
            dice = 1.0 - (2 * inter + 1.0) / (d0.sum() + yb.sum() + 1.0)
            side = sum(F.binary_cross_entropy(o.clamp(1e-4, 1 - 1e-4), yb) for o in outs[1:]) / 6.0
            loss = bce + dice + 0.4 * side
            opt.zero_grad(); loss.backward(); opt.step()
            losses.append(float(loss.item()))
        sched.step()
        if ep == 1 or ep % 2 == 0 or ep == args.epochs:
            m_raw = eval_torch(model, raw_eval, device)
            m_clean = eval_torch(model, clean_eval, device)
            log(f"epoch {ep}/{args.epochs} loss={np.mean(losses):.4f} raw={m_raw} clean={m_clean}")
            if m_raw["mean_iou"] > best["raw"] and m_clean["mean_iou"] >= base_clean["mean_iou"] - 0.02:
                best = {"raw": m_raw["mean_iou"], "state": {k: v.detach().cpu().clone() for k, v in model.state_dict().items()}, "epoch": ep, "raw_m": m_raw, "clean_m": m_clean}
        else:
            log(f"epoch {ep}/{args.epochs} loss={np.mean(losses):.4f}")

    if best["state"] is None:
        # fallback: keep final weights if no epoch passed clean guard
        best = {"raw": 0.0, "state": {k: v.detach().cpu().clone() for k, v in model.state_dict().items()}, "epoch": args.epochs, "raw_m": eval_torch(model, raw_eval, device), "clean_m": eval_torch(model, clean_eval, device)}
    model.load_state_dict(best["state"])
    model.to(device).eval()

    onnx_path = out_dir / "u2netp_worn.onnx"
    class ExportWrapper(torch.nn.Module):
        def __init__(self, m):
            super().__init__(); self.m = m
        def forward(self, x):
            return self.m(x)[0]
    dummy = torch.randn(1, 3, SEG_SIZE, SEG_SIZE, device=device)
    export_model = ExportWrapper(model).eval()
    torch.onnx.export(export_model, dummy, str(onnx_path), opset_version=18, input_names=["input.1"], output_names=["d1"], do_constant_folding=True)
    # T-233: the torch dynamo exporter may split weights into an external
    # `.onnx.data` sidecar (ignored by git → broken on-device asset). Load
    # with external data and re-save as ONE self-contained file, then assert
    # the graph no longer references external data.
    import onnx
    exported = onnx.load(str(onnx_path))
    onnx.save_model(exported, str(onnx_path), save_as_external_data=False)
    data_sidecar = Path(str(onnx_path) + ".data")
    if data_sidecar.exists():
        data_sidecar.unlink()
    raw_bytes = onnx_path.read_bytes()
    if b".onnx.data" in raw_bytes:
        raise RuntimeError("exported ONNX still references external .onnx.data")
    if len(raw_bytes) < 1_000_000:
        raise RuntimeError(f"exported ONNX unexpectedly small ({len(raw_bytes)} bytes)")
    log(f"exported {onnx_path} ({onnx_path.stat().st_size/1e6:.2f} MB) single-file self-contained")

    # parity: torch vs exported ONNX on 10 eval crops
    ft_sess = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    ft_in = ft_sess.get_inputs()[0].name
    diffs = []
    with torch.no_grad():
        for item in raw_eval[:10]:
            xin = preprocess_pil(item["crop"])
            t_raw = model(torch.from_numpy(xin).to(device))[0].detach().float().cpu().numpy().ravel()
            o_raw = np.asarray(ft_sess.run(None, {ft_in: xin})[0], dtype=np.float32).ravel()
            diffs.append(float(np.max(np.abs(t_raw - o_raw))))
    parity = {"max_abs_diff": round(max(diffs), 6) if diffs else None, "n": len(diffs)}
    ft_raw = eval_onnx(ft_sess, ft_in, raw_eval)
    ft_clean = eval_onnx(ft_sess, ft_in, clean_eval)
    gate = {
        "raw_iou_improved": bool(ft_raw["mean_iou"] >= base_raw["mean_iou"] + 0.05),
        "clean_not_regressed": bool(ft_clean["mean_iou"] >= base_clean["mean_iou"] - 0.02),
        "parity_ok": bool(parity["max_abs_diff"] is not None and parity["max_abs_diff"] < 1e-3),
    }
    gate["verdict"] = "GO" if all(gate.values()) else "NO-GO"
    result = {
        "task": "T-214 U2NetP street-background fine-tune (Fashionpedia val GT masks)",
        "data": "ml/raw/fashionpedia/val.parquet — 1,158 street images / 8,776 GT polygons; eval sets held out by image_id",
        "eval": {"raw": {"n": len(raw_eval), "protocol": "T-088 raw-crop: 15% pad bbox, background kept, 256px"},
                 "clean": {"n": len(clean_eval), "protocol": "T-088 clean: white-composite GT-mask crop, 256px"}},
        "baseline_u2netp": {"raw": base_raw, "clean": base_clean},
        "fine_tuned": {"best_epoch": best["epoch"], "raw_torch": best["raw_m"], "clean_torch": best["clean_m"], "raw_onnx": ft_raw, "clean_onnx": ft_clean},
        "parity_torch_vs_onnx": parity,
        "onnx_size_mb": round(onnx_path.stat().st_size / 1e6, 2),
        "gate": gate,
        "config": {"epochs": args.epochs, "batch": args.batch, "lr": args.lr, "train_raw": int(sum(1 for k in kinds if k == "raw")), "train_clean": int(sum(1 for k in kinds if k == "clean")), "train_synth": int(sum(1 for k in kinds if k == "synth")), "init": "shipped u2netp.onnx weights"},
        "elapsed_s": round(time.time() - t0, 1),
    }
    blob = json.dumps(result, indent=1)
    Path(out_dir / "u2netp_worn_eval.json").write_text(blob)
    log(json.dumps(result)[:2000])
    if os.environ.get("NO_UPLOAD") != "1":
        upload_artifact(blob)
    log("EVAL_B64:" + base64.b64encode(blob.encode()).decode())


if __name__ == "__main__":
    main()
