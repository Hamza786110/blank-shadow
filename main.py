import requests
from bs4 import BeautifulSoup
# from selenium import webdriver
# from selenium.webdriver.common.by import By
# from selenium.webdriver.support.ui import WebDriverWait
# from selenium.webdriver.support import expected_conditions as EC
import time 
import pandas as pd
import sys
import webbrowser
import numpy as np
import streamlit as st




# url="https://quotes.toscrape.com/js/"

# data=[]

# driver=webdriver.Chromt
# driver.get(url)
# time.sleep(5)

# while True:
#     soup=BeautifulSoup(driver.page_source,"html.parser")
#     quotes=soup.find_all("div",class_="quote")
#     for q in quotes:
#         quote=q.find("span",class_="text").text
#         author=q.find("small",class_="author")
#         for tag in q.find_all("a",class_="tag"):
#             tags=[]
#             tags.append(tag.text)
#         data.append([quote,author,", ".join(tags),page])
#     soup=BeautifulSout
#     try:
#         next_page=WebDriverWait(driver,5).until(
#             EC.element_to_be_clickable((By.CLASS_NAME,"next"))
#         )
#         next_page.clict
#         page+=1
#     except:
#         print("no more pages")
#         break


# df=pd.DataFrame(
#     data,
#     columns=["Quote","Author","Tags","Page"]
# )
# df.to_csv("Auto Scraper.csv",index=False)
# driver.quit


# base="""
# <div class="job">
#     <h3 class="title">Data Analyst</h3>
#     <span class="company">ABC Corp</span>
# </div>

# <div class="job">
#     <h3 class="title">ML Engineer</h3>
# </div>

# """

# soup=BeautifulSoup(base,"html.parser")

# job=soup.find_all("div",class_="job")

# for j in job:
#     job_title=j.find("h3",class_="title").text
#     company_name=j.find("span",class_="company")
#     if company_name:
#         company_name=company_name.text
#         print(job_title,"-",company_name)
#     else:
#         print(job_title,"-","company name not found")
        
# print


# base_url="https://quotes.toscrape.com/"
# html=requests.get(base_url)

# soup=BeautifulSoup(html.text,"html.parser")
# author_name=input("Enter the author name : ")
# quotes=soup.find_all("div",class_="quote")

# for quote in quotes:
#     author=quote.find("small",class_="author").text
#     if author_name.lowet==author.lowet:
#         text=quote.find("span",class_="text").text
#         print(text)
#     else:
#         continue
#     break

# base_url="""
# <div class="product">
#     <h2 class="title">iPhone 15</h2>
#     <span class="price">$999</span>
#     <a href="/iphone15">View</a>
# </div>

# <div class="product">
#     <h2 class="title">Samsung S24</h2>
#     <span class="price">$899</span>
#     <a href="/s24">View</a>
# </div>
# """
# soup=BeautifulSoup(base_url,"html.parser")
# data=[]
# products=soup.find_all("div",class_="product")
# for product in products:
#     product_name=product.find("h2",class_="title").text
#     price_tag=product.find("span",class_="price").text
#     link=product.find("a").get("href")

#     print(f"{product_name} and its price is {price_tag} at {link} \n")
#     data.append({
#         "name":product_name,
#         "price":price_tag,
#         "link":link})
    
# df=pd.DataFrame(data)

# print(df)


# base_site="https://example.com"

# for product in products:
#   product_name.append(product.find("h2",class_="title").text)
#   price_of_each_product.append(product.find("p",class_="price").text)
#   url.append(base_site+product.find("a").get("href"))

#   # print(price_of_each_product ,"-", product_name, "-" , url)

# df=pd.DataFrame({"Name":product_name,"Price":price_of_each_product,"URL":url})
# print(df)

# st.title("Students Marks ")

# name=st.text_input("Enter your name : ")
# rollno=st.slider("Your roll no : ",1,20)
# marks=st.number_input("Enter your marks : ",1,20)

# if st.button("Click if above requirments are satisfied") and marks>15:
#     st.success(f"Congrats {name},you are qualified for this test")
# else:
#     st.write("sorry you are not qualified")

base_url="https://www.amazon.in/s?k=phones+under+50000&page=3&crid=1H0QAOW225HTT&qid=1769939063&sprefix=phones+under+50%2Caps%2C521&xpid=Q73lpUd9AVz6C&ref=sr_pg_1"
headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept-Language": "en-IN,en-US;q=0.9,en;q=0.8"
    }
html=requests.get(base_url,headers=headers)

soup=BeautifulSoup(html.text,"html.parser")

phones=[]
products=soup.find_all("div",class_="sg-col-inner")

for product in products:
    name =product.find("h2",class_="a-size-medium a-spacing-none a-color-base a-text-normal").text
    rating=product.find("span",class_="a-size-small a-color-base").text
    price=product.find("span",class_="a-price-whole").text
    phones.append({
        "name":name,
        "Rating":rating,
        "price":price
    })

df=pd.DataFrame(phones)
print(df)