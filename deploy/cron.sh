#!/bin/sh
# 生成 crontab（时间为 UTC，与原 vercel.json 一致），busybox crond 前台运行
set -e
URL="http://app:3000/api/cron"
H="Authorization: Bearer ${CRON_SECRET}"
{
  for s in "1 1" "2 5" "3 9" "4 13"; do set -- $s
    echo "0 $2 * * * wget -q -T 330 -O- --header '$H' $URL/collect/$1 2>&1"
  done
  for s in "1 2" "2 6" "3 10" "4 14"; do set -- $s
    echo "0 $2 * * * wget -q -T 330 -O- --header '$H' $URL/review/$1 2>&1"
  done
} > /etc/crontabs/root
echo "[cron] 已加载 $(wc -l < /etc/crontabs/root) 条任务（UTC）"
exec crond -f -l 6
