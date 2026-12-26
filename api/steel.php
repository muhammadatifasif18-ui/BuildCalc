<?php
declare(strict_types=1);
/* Read-only, fixed manufacturer source. Fail closed on changed table. */
date_default_timezone_set('Asia/Karachi');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
const STEEL_URL='https://ittehad.com.pk/';
$cache=sys_get_temp_dir().DIRECTORY_SEPARATOR.'buildcalc-steel-'.hash('sha256',__DIR__).'.json';
$old=json_decode((string)@file_get_contents($cache),true);if(!is_array($old))$old=[];
if(isset($old['checkedAt'])&&time()-(int)$old['checkedAt']<86400){echo json_encode($old);exit;}
$lock=fopen($cache.'.lock','c');if(!$lock||!flock($lock,LOCK_EX|LOCK_NB)){echo json_encode($old?:['status'=>'busy','prices'=>[]]);exit;}
function steelPage(): string {
 if(!function_exists('curl_init')||!class_exists('DOMDocument'))throw new RuntimeException('Enable PHP cURL and DOM');
 $body='';$ch=curl_init(STEEL_URL);
 curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>false,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>12,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_USERAGENT=>'BuildCalc/16 (public price reader)',CURLOPT_WRITEFUNCTION=>function($c,$chunk)use(&$body){if(strlen($body)+strlen($chunk)>4000000)return 0;$body.=$chunk;return strlen($chunk);}]);
 $ok=curl_exec($ch);$code=curl_getinfo($ch,CURLINFO_HTTP_CODE);curl_close($ch);
 if(!$ok||$code!==200)throw new RuntimeException('Manufacturer source unavailable');return $body;
}
function parseSteel(string $html): array {
 $d=new DOMDocument();@$d->loadHTML($html,LIBXML_NONET|LIBXML_NOERROR|LIBXML_NOWARNING);
 foreach($d->getElementsByTagName('table') as $table){
  $header=false;$out=[];
  foreach($table->getElementsByTagName('tr') as $tr){
   $cells=[];foreach($tr->childNodes as $child)if($child instanceof DOMElement&&in_array(strtolower($child->tagName),['td','th'],true))$cells[]=trim(preg_replace('/\s+/u',' ',$child->textContent));
   if(count($cells)!==4)continue;
   if(preg_match('/grade\s*40.*ton/i',$cells[1])&&preg_match('/grade\s*60.*ton/i',$cells[2])&&preg_match('/grade\s*80.*ton/i',$cells[3])){$header=true;continue;}
   if(!$header||!preg_match('/\b(10|12|16|20|22|25)\s*mm\b/i',$cells[0],$m))continue;
   $size=(int)$m[1];foreach([40,60,80] as $i=>$g){
    if(!preg_match('/^(?:Rs\.?\s*)?([0-9,]+)\s*(?:\/-)?$/i',$cells[$i+1],$p))throw new RuntimeException('Unexpected rate format; previous values retained');
    $v=(float)str_replace(',','',$p[1]);if($v<100000||$v>600000)throw new RuntimeException('Rate outside expected PKR/ton range');
    $out['ittehad-'.$g.'-'.$size]=['rate'=>$v/1000,'date'=>date('Y-m-d')];
   }
  }
  if(count($out)===18)return $out;
 }
 throw new RuntimeException('Matching manufacturer grade/diameter rate table not found');
}
try{
 $prices=$old['prices']??[];$status='checked';$message='Official Ittehad manufacturer table checked; dealer references retain original dates.';
 try{$prices=parseSteel(steelPage());}catch(Throwable $e){$status='offline';$message=$e->getMessage();}
 $result=['status'=>$status,'checkedAt'=>time(),'prices'=>$prices,'message'=>$message];$tmp=$cache.'.'.getmypid().'.tmp';if(file_put_contents($tmp,json_encode($result))!==false)@rename($tmp,$cache);echo json_encode($result);
}finally{flock($lock,LOCK_UN);fclose($lock);}
